/* Original poster-style illustrations, drawn as inline SVG (no image downloads). */
let n = 0;
const sky = (a, b) => { const id = 'g' + (++n); return [id, `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`]; };
const svg = (vb, body) => `<svg class="art" viewBox="${vb}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`;
const pine = (x, y, h, c) => `<path d="M${x} ${y - h}l${h * .28} ${h * .42}h-${h * .12}l${h * .2} ${h * .32}h-${h * .12}l${h * .22} ${h * .26}h-${h * 1.0}l${h * .22}-${h * .26}h-${h * .12}l${h * .2}-${h * .32}h-${h * .12}z" fill="${c}"/>`;

/* small tiles, 100 x 120 */
const SCENES = {
  mountains: () => { const [g, d] = sky('#F6A45F', '#FBDDA8'); return d + `<rect width="100" height="120" fill="url(#${g})"/><circle cx="70" cy="36" r="13" fill="#FFF1D0"/>
    <path d="M-5 92 25 40l14 22 12-16 28 46z" fill="#A986C4"/><path d="M-5 100 18 66l20 26 22-36 45 44v20H-5z" fill="#6B4C8A"/>
    <path d="M18 66l7 9 5-4 8 21-20-26zM60 56l9 14 6-3-15-11z" fill="#F7E3C4" opacity=".85"/><path d="M-5 108c25-10 55-12 110-4v16H-5z" fill="#3F2D57"/>`; },
  beaches: () => { const [g, d] = sky('#F0835A', '#FFD28C'); return d + `<rect width="100" height="120" fill="url(#${g})"/><circle cx="50" cy="62" r="20" fill="#FFF1D0"/>
    <path d="M0 70h100v50H0z" fill="#3E9A9C"/><path d="M0 78c12-4 22 4 34 0s22 4 34 0 22 4 32 0v6c-10 4-20-4-32 0s-22-4-34 0-22-4-34 0z" fill="#8FD0C8" opacity=".8"/>
    <path d="M0 98c30-8 60-8 100 2v20H0z" fill="#F4D3A1"/><path d="M76 98c-2-16 2-30 10-40" stroke="#5A3A1E" stroke-width="2.5" fill="none"/>
    <path d="M86 58c-10-4-18 0-20 6 6-3 13-3 20-6zm0 0c8-6 16-4 18 2-6-2-12-2-18-2zm0 0c-2-8 2-14 8-14-2 5-4 9-8 14z" fill="#4E6B2E"/>`; },
  heritage: () => { const [g, d] = sky('#E7A43D', '#F8DFA4'); return d + `<rect width="100" height="120" fill="url(#${g})"/><circle cx="50" cy="40" r="22" fill="#FCEBC6"/>
    <path d="M22 104V70h56v34z" fill="#9C3F2C"/><path d="M34 70c0-12 7-20 16-24 9 4 16 12 16 24z" fill="#9C3F2C"/><path d="M50 40v6" stroke="#9C3F2C" stroke-width="2"/>
    <path d="M14 104V80h10v24zM76 104V80h10v24z" fill="#7A2F22"/><path d="M44 104V88a6 6 0 0 1 12 0v16z" fill="#F8DFA4"/><path d="M0 104h100v16H0z" fill="#5E2418"/>`; },
  nature: () => { const [g, d] = sky('#CFE2A8', '#F6E9BC'); return d + `<rect width="100" height="120" fill="url(#${g})"/><circle cx="28" cy="34" r="10" fill="#FFF6D8"/>
    <path d="M-5 84c30-16 70-16 110-2v38H-5z" fill="#8DAE5E"/>${pine(66, 100, 52, '#4E6B2E')}${pine(40, 106, 42, '#3B5422')}${pine(86, 108, 36, '#2F4A1E')}${pine(14, 110, 34, '#2F4A1E')}
    <path d="M-5 104c40-6 70-6 110 0v16H-5z" fill="#2F4A1E"/>`; },
  adventure: () => { const [g, d] = sky('#7E5AA8', '#F08A5A'); return d + `<rect width="100" height="120" fill="url(#${g})"/><circle cx="24" cy="30" r="2" fill="#FFF1D0"/><circle cx="80" cy="22" r="1.5" fill="#FFF1D0"/>
    <path d="M-5 110 46 30l55 80z" fill="#3F2D57"/><path d="M46 30l-12 19 7-3 5 6 6-6 7 4z" fill="#F7E3C4"/><path d="M46 30V14" stroke="#F7E3C4" stroke-width="1.6"/><path d="M46 14h12l-3 4 3 4H46z" fill="#F08A3A"/>
    <path d="M-5 112c30-8 70-8 110 0v8H-5z" fill="#2A1C3B"/>`; },
  food: () => { const [g, d] = sky('#E2703A', '#F7C47C'); return d + `<rect width="100" height="120" fill="url(#${g})"/>
    <path d="M36 52c-6-8 6-10 0-18M50 50c-6-8 6-10 0-18M64 52c-6-8 6-10 0-18" stroke="#FFF1D0" stroke-width="3" stroke-linecap="round" fill="none" opacity=".9"/>
    <path d="M16 64h68c0 20-15 32-34 32S16 84 16 64z" fill="#6B2E2E"/><path d="M16 64h68" stroke="#FCE3B8" stroke-width="3"/><path d="M38 96h24l-3 6H41z" fill="#4A1E1E"/>
    <path d="M0 104h100v16H0z" fill="#8F3B22"/>`; },
  spirituality: () => { const [g, d] = sky('#4B2E5C', '#D9775A'); return d + `<rect width="100" height="120" fill="url(#${g})"/><circle cx="50" cy="56" r="26" fill="#F2A65A" opacity=".35"/>
    <path d="M30 98V70h40v28z" fill="#2E1E3A"/><path d="M36 70l14-26 14 26z" fill="#2E1E3A"/><path d="M50 44v-8" stroke="#2E1E3A" stroke-width="2"/>
    <path d="M38 104h24c0 6-5 9-12 9s-12-3-12-9z" fill="#E9B44C"/><path d="M50 104c-4-4-4-9 0-14 4 5 4 10 0 14z" fill="#FFD27A"/><path d="M0 112h100v8H0z" fill="#1E1428"/>`; },
  roadtrips: () => { const [g, d] = sky('#F0A04B', '#FBDCA2'); return d + `<rect width="100" height="120" fill="url(#${g})"/><circle cx="74" cy="32" r="11" fill="#FFF1D0"/>
    <path d="M-5 64c20-14 40-10 60-2s35 6 50-6v64H-5z" fill="#C7713E"/><path d="M-5 80c30-14 60-6 110-12v52H-5z" fill="#9C4E2C"/>
    <path d="M44 120c4-14 22-18 18-30-3-8-16-8-14-18 1-4 4-6 8-8h4c-4 2-6 4-6 8-1 8 14 10 16 20 3 14-12 18-14 28z" fill="#F7E3C4"/>${pine(18, 106, 30, '#3F2D57')}${pine(86, 110, 26, '#3F2D57')}`; }
};
export const scene = id => svg('0 0 100 120', (SCENES[id] || SCENES.mountains)());

/* home hero, 400 x 300 */
export const heroArt = () => { const g = 'g' + (++n); return svg('0 0 400 300', `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4B2E5C"/><stop offset=".45" stop-color="#B9667A"/><stop offset=".75" stop-color="#F5A55C"/></linearGradient></defs>
  <rect width="400" height="300" fill="url(#${g})"/>
  <circle cx="292" cy="118" r="44" fill="#FFE2A8"/><circle cx="292" cy="118" r="60" fill="#FFE2A8" opacity=".18"/>
  <path d="M0 170 70 92l42 46 38-58 64 82 40-40 64 66 82-58v170H0z" fill="#9E7CC0"/>
  <path d="M70 92l14 16 10-6 18 30-42-40zM150 80l16 26 10-4-26-22z" fill="#F7E3C4" opacity=".8"/>
  <path d="M0 200c40-34 90-40 140-22s90 14 130-10 90-20 130 0v132H0z" fill="#6B4C8A"/>
  <path d="M0 232c60-26 120-24 190-8s140 6 210-14v90H0z" fill="#C7713E"/>
  <path d="M172 300c10-30 70-34 62-62-5-16-40-16-36-36 2-8 9-12 18-14h8c-10 4-14 8-14 14-2 14 36 18 40 38 6 30-44 38-48 60z" fill="#FCE8C6"/>
  <path d="M176 300c10-26 64-32 58-60" stroke="#E9B44C" stroke-width="2" stroke-dasharray="6 8" fill="none"/>
  ${pine(40, 300, 110, '#2E1E3A')}${pine(92, 300, 82, '#3F2D57')}${pine(320, 300, 96, '#2E1E3A')}${pine(366, 300, 120, '#3F2D57')}
  <path d="M0 284c80-8 160-10 400-2v18H0z" fill="#2E1E3A"/>`); };

/* bottom bar hills */
export const navHills = () => `<svg class="hills" viewBox="0 0 400 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0 34c22 0 30-22 58-22s38 22 62 22 34-28 70-28 44 28 68 28 32-22 60-22 34 22 52 22 22-6 30-12v78H0z" fill="#4E6B2E"/><path d="M0 46c30-6 60-4 90 2s60 4 100-4 70-4 110 2 70 2 100-4v48H0z" fill="#3F5A24"/></svg>`;
