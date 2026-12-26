// lang.js - English and Italian for the photo page and its sign-in. The English
// text is the key; what is missing here stays English. The language is the
// phone's own, or the one chosen on the page (kept in that browser only).
'use strict';

var Lang = (function () {
  var IT = {
    'TV Home Photos': 'Foto di TV Home', 'Photos': 'Foto', 'Connected': 'Connesso', 'TV not reachable': 'TV non raggiungibile', 'Sign out': 'Esci',
    "The background photos of the TV's Home screen. They change in this order.": 'Le foto di sfondo della schermata Home della TV. Cambiano in questo ordine.',
    'Drop photos here, or tap to choose': 'Trascina qui le foto o tocca per sceglierle',
    'Next, you choose which part of each photo the TV shows': 'Poi scegli quale parte di ogni foto mostra la TV',
    'Choose what the TV shows': 'Scegli cosa mostra la TV', 'Photo {0} of {1}': 'Foto {0} di {1}',
    'Zoom': 'Zoom', 'Centre': 'Centra', 'Rotate': 'Ruota', 'Add': 'Aggiungi', 'Add all': 'Aggiungi tutte', 'Cancel': 'Annulla',
    'Drag the photo to move it, pinch or use the slider to zoom. The clock and the dock show where the TV puts them.': "Trascina la foto per spostarla; per lo zoom usa due dita o il cursore. L'orologio e il dock mostrano dove li mette la TV.",
    'Slideshow': 'Presentazione', 'Loading…': 'Caricamento…', 'Next photo after': 'Cambia foto ogni', 'How long each photo stays on the TV': 'Quanto resta ogni foto sulla TV',
    '1 hour': '1 ora',
    'Tap a photo to show it on the TV now. Drag to reorder, or select one and use': 'Tocca una foto per mostrarla subito sulla TV. Trascina per riordinare, oppure selezionane una e usa',
    'Language': 'Lingua', 'Of this page, on this device': 'Di questa pagina, su questo dispositivo', 'Automatic': 'Automatica',
    '✓ New photo every {0}': '✓ Nuova foto ogni {0}',
    '{0} — tap to show on the TV, drag or use the arrow keys to reorder': '{0} — tocca per mostrarla sulla TV, trascina o usa le frecce per riordinare',
    'On TV': 'Sulla TV', 'Remove photo': 'Rimuovi foto',
    '1 photo · {1} each': '1 foto · {1}', '{0} photos · {1} each · drag to reorder': '{0} foto · {1} ciascuna · trascina per riordinare',
    'No photos yet: add some above.': 'Ancora nessuna foto: aggiungine qui sopra.',
    '✓ Order saved': '✓ Ordine salvato', '✕ Could not save order': "✕ Impossibile salvare l'ordine", '✓ On the TV in a few seconds': '✓ Tra qualche secondo sulla TV',
    'Remove this photo from the TV?': 'Rimuovere questa foto dalla TV?', '✓ Removed': '✓ Rimossa',
    'the phone no longer gives access to it: choose it again': 'il telefono non permette più di leggerla: sceglila di nuovo',
    'a HEIC photo, which this browser cannot open: save it as JPEG first': 'una foto HEIC, che questo browser non apre: prima salvala come JPEG',
    'cannot read this picture': 'impossibile leggere questa immagine', 'cannot convert this picture': 'impossibile convertire questa immagine',
    'The TV keeps at most {0} photos. Remove some first.': 'La TV tiene al massimo {0} foto. Prima rimuovine qualcuna.',
    '{0} of {1} added': '{0} di {1} aggiunte', 'Not added — {0}': 'Non aggiunte — {0}',
    // sign-in
    'TV Home Photos · Sign in': 'Foto di TV Home · Accedi', 'Sign in': 'Accedi', 'Password': 'Password',
    "Enter the password to manage the TV's photos.": 'Inserisci la password per gestire le foto della TV.', 'The TV is not reachable.': 'La TV non è raggiungibile.',
    // what the TV answers (server.js)
    'sign in first': 'prima accedi', 'Too many wrong passwords. Try again in 15 minutes.': 'Troppe password sbagliate. Riprova tra 15 minuti.', 'Wrong password.': 'Password sbagliata.',
    'busy, try again in a moment': 'occupata, riprova tra un attimo', 'no such photo': "questa foto non c'è più",
    'photo too big (40 MB at most)': 'foto troppo grande (massimo 40 MB)', 'at most 300 photos': 'al massimo 300 foto', 'no room: remove some photos first': 'spazio esaurito: prima rimuovi qualche foto',
    'not a JPEG, PNG or WebP picture': "non è un'immagine JPEG, PNG o WebP"
  };
  var KEY = 'tvhome_lang', chosen = '', fixed = null;
  try { chosen = localStorage.getItem(KEY) || ''; } catch (e) {}
  if (chosen !== 'it' && chosen !== 'en') chosen = '';

  function now() { return chosen || (/^it\b/i.test(navigator.language || '') ? 'it' : 'en'); }
  // t('Photo {0} of {1}', 2, 5)
  function t(text) {
    var values = arguments;
    var s = now() === 'it' && IT.hasOwnProperty(text) ? IT[text] : String(text);
    return s.replace(/\{(\d)\}/g, function (all, n) { return Number(n) + 1 in values ? values[Number(n) + 1] : all; });
  }
  // The texts written in the page itself, found once: later calls translate the same ones again.
  function page() {
    if (!fixed) {
      fixed = [];
      var walk = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT, null, false), n;
      while ((n = walk.nextNode())) if (n.data.trim() && !/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) fixed.push([n, n.data]);
    }
    document.documentElement.lang = now();
    fixed.forEach(function (f) { var core = f[1].trim(); f[0].data = f[1].replace(core, function () { return t(core); }); });
  }
  function set(v) {
    chosen = v === 'it' || v === 'en' ? v : '';
    try { if (chosen) localStorage.setItem(KEY, chosen); else localStorage.removeItem(KEY); } catch (e) {}
  }
  return { t: t, page: page, set: set, chosen: function () { return chosen; } };
})();
var T = Lang.t;
