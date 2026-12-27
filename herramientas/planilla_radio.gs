// 66.6 EN VIVO (18.7): botón de la planilla «Archivo de página Basura Moderna», menú «Radio 66.6».
// Se pega en Extensiones → Apps Script, con el servicio «YouTube Data API v3» agregado (Servicios → +).
// Usa la cuenta de Google de quien lo aprieta; no lleva claves.
//
// «Traer canciones nuevas y completar» hace, en la pestaña «Radio»:
//   1. agrega al final los videos de la lista de YouTube «66.6 EN VIVO» que todavía no están (título y link);
//   2. escribe la duración que falte (m:ss), preguntándole a YouTube;
//   3. pasa todos los títulos a mayúsculas.
// No borra filas ni cambia lo que ya está escrito (salvo las mayúsculas). Si la pestaña está publicada en la web,
// la construcción diaria del sitio la lee sola (herramientas/en_vivo.py).

const LISTA = 'PLQeGxsTShDws';
const VIDEO = /(?:[?&]v=|youtu\.be\/|\/shorts\/|\/embed\/|\/live\/)([A-Za-z0-9_-]{11})/;

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Radio 66.6').addItem('Traer canciones nuevas y completar', 'actualizarRadio').addToUi();
}

function idDe(url) {
  const m = String(url).match(VIDEO);
  return m ? m[1] : null;
}

function mmss(iso) {  // «PT4M53S» → «4:53», «PT1H2M3S» → «1:02:03»
  const m = String(iso).match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/) || [];
  const s = (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0);
  if (!s) return '';
  const h = Math.floor(s / 3600), mi = Math.floor(s % 3600 / 60), dos = n => String(n).padStart(2, '0');
  return h ? h + ':' + dos(mi) + ':' + dos(s % 60) : mi + ':' + dos(s % 60);
}

function actualizarRadio() {
  const hoja = SpreadsheetApp.getActive().getSheetByName('Radio');
  const filasDe = () => hoja.getLastRow() > 1 ? hoja.getRange(2, 2, hoja.getLastRow() - 1, 3).getValues() : [];  // B título, C link, D duración
  const tengo = new Set(filasDe().map(f => idDe(f[1])).filter(Boolean));

  // 1. Lo nuevo de la lista (los privados y borrados no se pueden poner)
  const nuevas = [];
  let pagina;
  do {
    const r = YouTube.PlaylistItems.list('snippet,status', { playlistId: LISTA, maxResults: 50, pageToken: pagina });
    r.items.forEach(it => {
      const id = it.snippet.resourceId.videoId;
      if (tengo.has(id) || it.status.privacyStatus === 'private' || it.snippet.title === 'Deleted video') return;
      tengo.add(id);
      nuevas.push([it.snippet.title, 'https://www.youtube.com/watch?v=' + id, '']);
    });
    pagina = r.nextPageToken;
  } while (pagina);
  if (nuevas.length) hoja.getRange(hoja.getLastRow() + 1, 2, nuevas.length, 3).setValues(nuevas);

  // 2. Las duraciones que faltan, de a 50 por pregunta
  const filas = filasDe();
  const faltan = filas.map((f, i) => [i, idDe(f[1])]).filter(([i, id]) => id && !String(filas[i][2]).trim());
  for (let k = 0; k < faltan.length; k += 50) {
    const grupo = faltan.slice(k, k + 50);
    const dur = {};
    YouTube.Videos.list('contentDetails', { id: grupo.map(g => g[1]).join(',') }).items.forEach(v => { dur[v.id] = mmss(v.contentDetails.duration); });
    grupo.forEach(([i, id]) => { if (dur[id]) filas[i][2] = dur[id]; });
  }

  // 3. Todo en mayúsculas, y la duración como texto (si no, la planilla la lee como hora)
  filas.forEach(f => { f[0] = String(f[0]).toUpperCase(); });
  if (filas.length) {
    hoja.getRange(2, 4, filas.length, 1).setNumberFormat('@');
    hoja.getRange(2, 2, filas.length, 3).setValues(filas);
  }
  const sinDuracion = filas.filter(f => idDe(f[1]) && !String(f[2]).trim()).length;
  SpreadsheetApp.getActive().toast(nuevas.length + ' canciones nuevas · ' + (faltan.length - sinDuracion) + ' duraciones escritas' +
    (sinDuracion ? ' · ' + sinDuracion + ' sin duración (revísalas)' : ''), 'Radio 66.6', 8);
}
