/* Get Hired · interactive SVG icons + avatar characters (shared by the game and the dashboard).
   Icons.svg(name, cls)     → inline SVG string (outlined comic style, draws itself in)
   Icons.avatar(id, cls)    → SVG character that blinks, follows the pointer and reacts to taps
   <i data-icon="name"></i> in HTML is replaced automatically.
   Hover / tap any button, .ic-host or icon to replay its animation. */
(function () {
  // name: [hover effect, fill colour for .fl shapes, markup]
  const I = {
    briefcase: ['swing', '#B5651D', '<rect class="fl" x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>'],
    clock: ['spin', '#fff', '<circle class="fl" cx="12" cy="12" r="10"/><path class="hand" d="M12 6v6l4 2"/>'],
    laptop: ['bounce', '#9CC0FF', '<rect class="fl" x="3" y="4" width="18" height="12" rx="2"/><path d="M2 20h20"/>'],
    bot: ['wiggle', '#7CF2FF', '<path d="M12 8V4H8"/><rect class="fl" x="4" y="8" width="16" height="12" rx="2"/><path d="M2 14h2M20 14h2M15 13v2M9 13v2"/>'],
    tie: ['swing', '#E8402F', '<path class="fl" d="M10 2h4l-1 4 2.5 10L12 21l-3.5-5L11 6z"/>'],
    headset: ['bounce', '#2D5BFF', '<path d="M3 15v-3a9 9 0 0 1 18 0v3"/><rect class="fl" x="2" y="14" width="5" height="7" rx="1.5"/><rect class="fl" x="17" y="14" width="5" height="7" rx="1.5"/><path d="M19 21v1h-5"/>'],
    goggles: ['pulse', '#E879F9', '<path class="fl" d="M2 11a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v3a3 3 0 0 1-3 3h-4l-2-2h-2l-2 2H5a3 3 0 0 1-3-3z"/>'],
    check: ['pop', '#2BD46F', '<circle class="fl" cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/>'],
    alert: ['wiggle', '#FFC83D', '<path class="fl" d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>'],
    xmark: ['shake', '#FF5A4A', '<circle class="fl" cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>'],
    flame: ['flicker', '#FF7A1A', '<path class="fl" d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4.1 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.3 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>'],
    timer: ['spin', '#fff', '<path d="M10 2h4"/><circle class="fl" cx="12" cy="14" r="8"/><path class="hand" d="m12 14 3-3"/>'],
    shuffle: ['flip', 'none', '<path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22"/><path d="m18 2 4 4-4 4M2 6h1.9c1.5 0 2.9.9 3.6 2.2M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8M18 14l4 4-4 4"/>'],
    eye: ['blink', '#fff', '<path class="fl" d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'],
    chair: ['bounce', '#C9844B', '<path class="fl" d="M7 2h10v9H7z"/><path class="fl" d="M5 11h14v4H5z"/><path d="M6 15v7M18 15v7M7 6h10"/>'],
    handshake: ['shake', '#FBD9B0', '<path class="fl" d="m11 17 2 2a1 1 0 1 0 3-3"/><path class="fl" d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.9-3.9a3 3 0 0 0-4.2 0l-.9.9a1 1 0 1 1-3-3l2.8-2.8a5.8 5.8 0 0 1 7.1-.9l.5.3a2 2 0 0 0 1.4.3L21 4"/><path d="m21 3 1 11h-2M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3M3 4h8"/>'],
    hourglass: ['flip', '#FFC83D', '<path d="M5 22h14M5 2h14"/><path class="fl" d="M17 22v-4.2a2 2 0 0 0-.6-1.4L12 12l-4.4 4.4a2 2 0 0 0-.6 1.4V22M7 2v4.2a2 2 0 0 0 .6 1.4L12 12l4.4-4.4a2 2 0 0 0 .6-1.4V2"/>'],
    send: ['launch', '#fff', '<path class="fl" d="M14.5 21.7a.5.5 0 0 0 .9 0l6.5-19a.5.5 0 0 0-.6-.6l-19 6.5a.5.5 0 0 0 0 .9l7.9 3.2a2 2 0 0 1 1.1 1.1z"/><path d="m21.9 2.1-10.9 11"/>'],
    medal: ['swing', '#FFC83D', '<path d="M15.5 12.9 17 22l-5-3-5 3 1.5-9.1"/><circle class="fl" cx="12" cy="8" r="6"/>'],
    trophy: ['bounce', '#FFC83D', '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.7V17c0 .6-.5 1-1 1.2C7.9 18.8 7 20.2 7 22M14 14.7V17c0 .6.5 1 1 1.2 1.2.6 2 2 2 3.8"/><path class="fl" d="M18 2H6v7a6 6 0 0 0 12 0z"/>'],
    refresh: ['spin', 'none', '<path d="M3 12a9 9 0 0 1 9-9 9.8 9.8 0 0 1 6.7 2.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.8 9.8 0 0 1-6.7-2.7L3 16M8 16H3v5"/>'],
    phone: ['wiggle', '#9CC0FF', '<rect class="fl" x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>'],
    mic: ['pulse', '#FF5A4A', '<path class="fl" d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3"/>'],
    chart: ['bounce', '#2BD46F', '<path d="M3 3v18h18"/><path class="fl" d="M17 17V9h3v8zM12 17V5h3v12zM7 17v-3h3v3z"/>'],
    flag: ['wave', '#fff', '<path class="fl" d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>'],
    rocket: ['launch', '#fff', '<path class="fl" d="M4.5 16.5c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9a2.2 2.2 0 0 0-2.9-.1z"/><path class="fl" d="m12 15-3-3a22 22 0 0 1 2-4A12.9 12.9 0 0 1 22 2c0 2.7-.8 7.5-6 11a22.4 22.4 0 0 1-4 2z"/><path d="M9 12H4s.6-3 2-4c1.6-1.1 5 0 5 0M12 15v5s3-.6 4-2c1.1-1.6 0-5 0-5"/>'],
    door: ['swing', '#C9844B', '<path d="M13 4h3a2 2 0 0 1 2 2v14M2 20h3M13 20h9"/><path class="fl" d="M13 4.6v16.1a1 1 0 0 1-1.2 1L5 20V5.6a2 2 0 0 1 1.5-1.9l4-1A2 2 0 0 1 13 4.6z"/><path d="M10 12v.01"/>'],
    key: ['wiggle', '#FFC83D', '<circle class="fl" cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>'],
    cup: ['wiggle', '#C9844B', '<path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path class="fl" d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z"/><path d="M6 2v2M10 2v2M14 2v2"/>'],
    paperclip: ['wiggle', 'none', '<path d="m16 6-8.4 8.6a2 2 0 0 0 2.8 2.8l8.4-8.6a4 4 0 0 0-5.6-5.6l-8.5 8.6a6 6 0 1 0 8.5 8.5L21 12.3"/>'],
    clipboard: ['bounce', '#fff', '<path class="fl" d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/><path d="m9 14 2 2 4-4"/>'],
    crown: ['bounce', '#FFC83D', '<path class="fl" d="M11.6 3.3a.5.5 0 0 1 .8 0l3 5.6a1 1 0 0 0 1.5.3l4.3-3.7a.5.5 0 0 1 .8.5l-2.8 10.3a1 1 0 0 1-1 .7H5.8a1 1 0 0 1-1-.7L2 6a.5.5 0 0 1 .8-.5l4.3 3.7a1 1 0 0 0 1.5-.3z"/><path d="M5 21h14"/>'],
    zap: ['flicker', '#FFE14D', '<path class="fl" d="M4 14a1 1 0 0 1-.8-1.6l9.9-10.2a.5.5 0 0 1 .9.5L12.1 8.7A1 1 0 0 0 13 10h7a1 1 0 0 1 .8 1.6l-9.9 10.2a.5.5 0 0 1-.9-.5l1.9-6A1 1 0 0 0 11 14z"/>'],
    snail: ['crawl', '#8BD17C', '<path d="M2 18h15a4 4 0 0 0 4-4V8M19 4l1.5 4M23 4l-2 4"/><circle class="fl" cx="9" cy="12" r="6"/><path d="M9 12a2 2 0 1 0 2-2"/>'],
    ticket: ['wiggle', '#9CC0FF', '<path class="fl" d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2z"/><path d="M13 5v2M13 17v2M13 11v2"/>'],
    bug: ['crawl', '#8BD17C', '<rect class="fl" x="8" y="6" width="8" height="14" rx="4"/><path d="M12 20v-9M14.1 3.9 16 2M8 2l1.9 1.9M9 7.1v-1a3 3 0 0 1 6 0v1M6 13H2M22 13h-4M3 21c0-2.1 1.7-3.9 3.8-4M21 5c0 2.1-1.6 3.8-3.5 4M3 5c0 2.1 1.6 3.8 3.5 4M21 21c0-2.1-1.7-3.9-3.8-4"/>'],
    ladder: ['bounce', '#C9844B', '<path d="M8 2v20M16 2v20M8 6h8M8 11h8M8 16h8"/>'],
    arrow: ['nudge', 'none', '<path d="M5 12h14M12 5l7 7-7 7"/>'],
    party: ['pop', '#FF5A4A', '<path class="fl" d="M5.8 11.3 2 22l10.7-3.8"/><path d="M4 3h.01M22 8h.01M15 2h.01M22 20h.01M22 2l-2.2.8a2.9 2.9 0 0 0-2 3.1c.1.9-.6 1.6-1.5 1.6h-.4c-.9 0-1.6.6-1.8 1.4L14 10M22 13l-.8-.3c-.9-.3-1.8.2-2 1.1-.1.7-.7 1.2-1.4 1.2H17M11 2l.3.8c.3.9-.2 1.8-1.1 2-.7.1-1.2.7-1.2 1.4V7"/><path d="M11 13c1.9 1.9 2.8 4.2 2 5-.8.8-3.1-.1-5-2-1.9-1.9-2.8-4.2-2-5 .8-.8 3.1.1 5 2z"/>'],
    trendup: ['bounce', 'none', '<path d="M22 7 13.5 15.5l-5-5L2 17M16 7h6v6"/>'],
    trenddown: ['shake', 'none', '<path d="m22 17-8.5-8.5-5 5L2 7M16 17h6v-6"/>'],
    meh: ['wiggle', '#FFE14D', '<circle class="fl" cx="12" cy="12" r="10"/><path d="M8 15h8M9 9h.01M15 9h.01"/>'],
    mail: ['launch', '#fff', '<rect class="fl" x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-9 5.7a2 2 0 0 1-2 0L2 7"/>'],
    gamepad: ['wiggle', '#9CC0FF', '<path class="fl" d="M17.3 5H6.7a4 4 0 0 0-4 3.6C2.6 9.4 2 14.5 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.4-1.4a2 2 0 0 1 1.4-.6h4.4a2 2 0 0 1 1.4.6L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.5-.6-6.6-.7-7.3A4 4 0 0 0 17.3 5z"/><path d="M6 11h4M8 9v4M15 12h.01M18 10h.01"/>'],
    printer: ['bounce', '#fff', '<path d="M6 9V2h12v7"/><path class="fl" d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>'],
    call: ['shake', '#fff', '<path class="fl" d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.9.6 2.8.7a2 2 0 0 1 1.7 2z"/>'],
    music: ['bounce', '#fff', '<path d="M9 18V5l12-2v13"/><circle class="fl" cx="6" cy="18" r="3"/><circle class="fl" cx="18" cy="16" r="3"/>'],
    video: ['pulse', '#fff', '<path d="m16 13 5.2 3.5a.5.5 0 0 0 .8-.4V7.9a.5.5 0 0 0-.8-.4L16 10.5"/><rect class="fl" x="2" y="6" width="14" height="12" rx="2"/>'],
    planet: ['spin', '#fff', '<circle class="fl" cx="12" cy="12" r="5.5"/><path d="M4.5 15.5C2.6 17.4 2.6 19 5 19c3 0 8-2.7 11.7-6 3.7-3.4 5.2-6.4 2.6-6.9-.9-.2-2.1 0-3.4.5"/>'],
    glasses: ['bounce', '#111', '<circle class="fl" cx="6" cy="15" r="4"/><circle class="fl" cx="18" cy="15" r="4"/><path d="M14 15a2 2 0 0 0-4 0M2.5 13 5 7c.7-1.3 1.4-2 3-2M21.5 13 19 7c-.7-1.3-1.5-2-3-2"/>'],
    users: ['bounce', '#fff', '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/><circle class="fl" cx="9" cy="7" r="4"/>'],
    drop: ['drip', '#8FD3FF', '<path class="fl" d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5S5 13 5 15a7 7 0 0 0 7 7z"/>'],
    camera: ['pop', '#fff', '<path class="fl" d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>'],
    walk: ['crawl', 'none', '<circle cx="13" cy="4" r="2"/><path d="m9 20 3-6 3 2v5M8 12l2-4 4-1 3 4 3 1M10 8l-1 5-4 1"/>'],
    sparkle: ['spin', '#FFE14D', '<path class="fl" d="M12 2 14 10l8 2-8 2-2 8-2-8-8-2 8-2z"/>'],
  };

  const AV = {
    a1: { skin: '#F2C29B', shirt: '#2EC4B6', front: '<path d="M15 27c0-11 8-16 17-16s17 5 17 15c-4-5-9-7-15-6-6 1-12 3-19 7z" fill="#3b2a20"/>' },
    a2: { skin: '#F7D2B6', shirt: '#E8402F', back: '<path d="M13 31c0-13 8-21 19-21s19 8 19 21v19H13z" fill="#7a4a2a"/>',
          front: '<path d="M15 27c2-9 9-14 17-14s15 5 17 14c-6-2-11-6-14-10-3 5-11 9-20 10z" fill="#7a4a2a"/>' },
    a3: { skin: '#A86B45', shirt: '#2D5BFF', front: '<path d="M15 25c1-9 8-14 17-14s16 5 17 14c-3-3-6-4-9-4-2 0-5-2-8-2s-6 2-9 2-5 1-8 4z" fill="#1a1a1a"/>',
          top: '<g fill="rgba(255,255,255,.25)" stroke="#111" stroke-width="2"><circle cx="25" cy="30" r="5.2"/><circle cx="39" cy="30" r="5.2"/><path d="M30.2 30h3.6" fill="none"/></g>' },
    a4: { skin: '#D9A27A', shirt: '#FFD84D', ears: false, back: '<path d="M12 34c0-14 9-23 20-23s20 9 20 23v14c-6 6-13 8-20 8s-14-2-20-8z" fill="#7C3AED"/>',
          front: '<path d="M15 26c2-8 9-13 17-13s15 5 17 13c-5-4-11-5-17-5s-12 1-17 5z" fill="#7C3AED"/>' },
    a5: { skin: '#FBD9C0', shirt: '#12a150', back: '<circle cx="32" cy="9" r="7" fill="#F5C542"/>',
          front: '<path d="M15 28c0-10 7-16 17-16s17 6 17 16c-5-6-11-8-17-8s-12 3-17 8z" fill="#F5C542"/>' },
    a6: { skin: '#E0AC7E', shirt: '#3D5AFE', mouth: '#F7E3CF', front: '<path d="M15 26c1-9 8-14 17-14s16 5 17 14c-5-3-10-4-17-4s-12 1-17 4z" fill="#4a2e1c"/>',
          beard: '<path d="M16 31c1 10 7 16 16 16s15-6 16-16c-3 3-6 4-9 3-2 3-5 4-7 4s-5-1-7-4c-3 1-6 0-9-3z" fill="#4a2e1c"/>' },
  };
  const LEGACY = { '🧑': 'a1', '👩': 'a2', '👨': 'a3', '🧕': 'a4', '👱‍♀️': 'a5', '🧔': 'a6' };
  const IDS = Object.keys(AV);

  const S = ' stroke="#111" stroke-width="2.5" stroke-linejoin="round"';
  const outline = (s) => s.replace(/<(path|circle|rect|ellipse)\b(?![^>]*stroke=)/g, '<$1' + S);

  function svg(name, cls = '') {
    const d = I[name];
    if (!d) return '';
    const body = d[2].replace(/<(path|circle|rect|line|ellipse)\b/g, '<$1 pathLength="1"');
    return `<svg class="ic ic-${name} draw ${cls}" data-fx="${d[0]}" style="--fl:${d[1]}" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
  }

  function avatar(id, cls = '') {
    const A = AV[LEGACY[id] || id] || AV.a1;
    const delay = (Math.random() * 4).toFixed(2);
    const ears = A.ears === false ? '' : `<circle cx="15.5" cy="31" r="3.6" fill="${A.skin}"/><circle cx="48.5" cy="31" r="3.6" fill="${A.skin}"/>`;
    const eye = (x) => `<g class="eye" transform="translate(${x} 31)"><ellipse rx="3" ry="3.6" fill="#fff"/><circle class="pupil" r="1.7" fill="#111" stroke="none"/></g>`;
    return `<svg class="avatar ${cls}" viewBox="0 0 64 64" aria-hidden="true">` + outline(
      `<path class="shirt" d="M9 64c0-12 10-18.5 23-18.5S55 52 55 64z" fill="${A.shirt}"/>` +
      `<path d="M27 46.5 32 53l5-6.5" fill="#fff"/>` +
      ears + (A.back || '') +
      `<circle cx="32" cy="30" r="17" fill="${A.skin}"/>` +
      (A.front || '') + (A.beard || '') +
      `<g class="eyes" style="animation-delay:-${delay}s">${eye(25)}${eye(39)}</g>` +
      `<circle cx="21" cy="37" r="2.4" fill="#ff8a8a" stroke="none" opacity=".55"/><circle cx="43" cy="37" r="2.4" fill="#ff8a8a" stroke="none" opacity=".55"/>` +
      `<path class="mouth" d="M27.5 38.5q4.5 4 9 0" fill="none" stroke="${A.mouth || '#111'}" stroke-width="2.3" stroke-linecap="round"/>` +
      `<ellipse class="mouth-o" cx="32" cy="40" rx="2.6" ry="3.2" fill="#7a1f1f"/>` +
      (A.top || '')) + `</svg>`;
  }

  const css = `
  .ic{width:1em;height:1em;display:inline-block;vertical-align:-.15em;overflow:visible;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;flex:none}
  .ic .fl{fill:var(--fl,none)}
  .ic.mono .fl{fill:none}
  .ic.draw path,.ic.draw circle,.ic.draw rect,.ic.draw line,.ic.draw ellipse{stroke-dasharray:1;stroke-dashoffset:1;animation:icDraw .7s cubic-bezier(.6,0,.3,1) forwards}
  .ic.draw .fl{fill-opacity:0;animation:icDraw .7s cubic-bezier(.6,0,.3,1) forwards,icFill .3s .45s forwards}
  @keyframes icDraw{to{stroke-dashoffset:0}}
  @keyframes icFill{to{fill-opacity:1}}
  .ic.fx[data-fx=spin]{animation:icSpin .6s cubic-bezier(.3,1.5,.5,1)}
  .ic.fx[data-fx=wiggle]{animation:icWiggle .5s}
  .ic.fx[data-fx=shake]{animation:icShake .45s}
  .ic.fx[data-fx=bounce]{animation:icBounce .55s cubic-bezier(.3,1.6,.5,1)}
  .ic.fx[data-fx=pop]{animation:icPop .45s cubic-bezier(.3,1.8,.5,1)}
  .ic.fx[data-fx=pulse]{animation:icPop .6s ease 2}
  .ic.fx[data-fx=swing]{animation:icSwing .8s;transform-origin:50% 0}
  .ic.fx[data-fx=flip]{animation:icFlip .6s cubic-bezier(.5,0,.3,1.4)}
  .ic.fx[data-fx=launch]{animation:icLaunch .7s ease-in-out}
  .ic.fx[data-fx=flicker]{animation:icFlicker .5s}
  .ic.fx[data-fx=crawl]{animation:icCrawl .8s}
  .ic.fx[data-fx=nudge]{animation:icNudge .5s}
  .ic.fx[data-fx=wave]{animation:icWave .6s;transform-origin:0 100%}
  .ic.fx[data-fx=blink]{animation:icBlink .4s}
  .ic.fx[data-fx=drip]{animation:icDrip .6s}
  @keyframes icSpin{from{transform:rotate(0)}to{transform:rotate(360deg)}}
  @keyframes icWiggle{20%{transform:rotate(-14deg)}40%{transform:rotate(12deg)}60%{transform:rotate(-8deg)}80%{transform:rotate(4deg)}}
  @keyframes icShake{20%{transform:translateX(-3px)}40%{transform:translateX(3px)}60%{transform:translateX(-2px)}80%{transform:translateX(2px)}}
  @keyframes icBounce{40%{transform:translateY(-30%) scale(1.1)}70%{transform:translateY(5%) scale(.95,1.05)}}
  @keyframes icPop{50%{transform:scale(1.35)}}
  @keyframes icSwing{25%{transform:rotate(16deg)}50%{transform:rotate(-12deg)}75%{transform:rotate(6deg)}}
  @keyframes icFlip{to{transform:rotate(180deg)}}
  @keyframes icLaunch{45%{transform:translate(60%,-60%) rotate(8deg);opacity:0}46%{transform:translate(-60%,60%);opacity:0}100%{transform:none;opacity:1}}
  @keyframes icFlicker{20%{transform:scale(1.15,.9)}40%{transform:scale(.9,1.15)}60%{transform:scale(1.1,.95)}}
  @keyframes icCrawl{50%{transform:translateX(25%) scaleX(1.1)}}
  @keyframes icNudge{50%{transform:translateX(35%)}}
  @keyframes icWave{30%{transform:skewY(-8deg)}60%{transform:skewY(6deg)}}
  @keyframes icBlink{50%{transform:scaleY(.1)}}
  @keyframes icDrip{50%{transform:translateY(30%) scale(.9,1.1)}}
  .ic.live .hand{animation:icHand 2.4s linear infinite;transform-origin:12px 12px}
  .ic-timer.live .hand{transform-origin:12px 14px}
  @keyframes icHand{to{transform:rotate(360deg)}}
  .ic-flame.live{animation:icFlame .5s ease-in-out infinite alternate;transform-origin:50% 100%}
  @keyframes icFlame{to{transform:scale(1.08,.92) rotate(3deg)}}
  .ic-hourglass.live{animation:icHg 2.4s cubic-bezier(.6,0,.3,1) infinite}
  @keyframes icHg{0%,40%{transform:rotate(0)}60%,100%{transform:rotate(180deg)}}
  .avatar{width:1em;height:1em;display:inline-block;vertical-align:-.15em;overflow:visible;cursor:pointer}
  .avatar .eyes{animation:avBlink 4.2s infinite;transform-origin:32px 31px}
  @keyframes avBlink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
  .avatar .pupil{transition:transform .12s}
  .avatar .mouth-o{display:none}
  .avatar.wow .mouth{display:none}.avatar.wow .mouth-o{display:inline}
  .avatar.wow{animation:avWow .6s cubic-bezier(.3,1.8,.5,1)}
  @keyframes avWow{40%{transform:translateY(-12%) scale(1.08)}}
  @media (prefers-reduced-motion:reduce){.ic,.ic *,.avatar,.avatar *{animation:none!important}.ic.draw *{stroke-dashoffset:0}.ic .fl{fill-opacity:1}}
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function hydrate(root = document) {
    root.querySelectorAll('i[data-icon]').forEach((el) => { el.outerHTML = svg(el.dataset.icon, el.className); });
  }
  function play(ic) {
    if (ic.classList.contains('avatar')) { ic.classList.remove('wow'); void ic.getBoundingClientRect(); ic.classList.add('wow'); clearTimeout(ic._w); ic._w = setTimeout(() => ic.classList.remove('wow'), 700); return; }
    ic.classList.remove('fx', 'draw'); void ic.getBoundingClientRect(); ic.classList.add('fx', 'draw');
    clearTimeout(ic._t); ic._t = setTimeout(() => ic.classList.remove('fx'), 1300);
  }
  function trigger(e) {
    const host = e.target.closest && e.target.closest('button, .ic-host, .ic, .avatar');
    if (!host || (e.type === 'pointerover' && e.relatedTarget && host.contains(e.relatedTarget))) return;
    if (host.matches('.ic, .avatar')) return play(host);
    host.querySelectorAll('.ic, .avatar').forEach(play);
  }
  document.addEventListener('pointerover', trigger);
  document.addEventListener('pointerdown', trigger);

  // avatars' eyes follow the pointer
  let px = -1, py = -1, raf = 0;
  const avs = document.getElementsByClassName('avatar');
  document.addEventListener('pointermove', (e) => {
    px = e.clientX; py = e.clientY;
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      for (let i = 0; i < avs.length && i < 60; i++) {
        const r = avs[i].getBoundingClientRect();
        if (!r.width) continue;
        const dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height * .48), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 150) * 1.3;
        const t = `translate(${(dx / d * k).toFixed(2)}px,${(dy / d * k).toFixed(2)}px)`;
        avs[i].querySelectorAll('.pupil').forEach((p) => { p.style.transform = t; });
      }
    });
  }, { passive: true });

  hydrate();
  window.Icons = { svg, avatar, hydrate, play, ids: IDS, legacy: LEGACY };
})();
