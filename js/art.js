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
/* region tiles */
Object.assign(SCENES, {
  north: () => { const [g, d] = sky('#6E8FC7', '#DCE6F2'); return d + `<rect width="100" height="120" fill="url(#${g})"/><circle cx="76" cy="26" r="9" fill="#FFF6DC"/>
    <path d="M-5 96 30 34l18 26 16-22 41 58z" fill="#8C9BBF"/><path d="M30 34l-9 16 6-2 4 6 5-6 6 3zM64 38l-7 10 5-1 5 4z" fill="#fff"/>
    <path d="M-5 104c30-12 70-14 110-4v20H-5z" fill="#3F5A7A"/>${pine(20, 112, 28, '#2E4058')}${pine(84, 114, 24, '#2E4058')}`; },
  south: () => { const [g, d] = sky('#F59A4E', '#FFE0A6'); return d + `<rect width="100" height="120" fill="url(#${g})"/><circle cx="32" cy="58" r="16" fill="#FFF1D0"/>
    <path d="M0 74h100v46H0z" fill="#2F8C8A"/><path d="M0 84c14-3 24 3 36 0s24 3 36 0 18 3 28 0" stroke="#9AD6CC" stroke-width="2" fill="none" opacity=".8"/>
    <path d="M70 104c-1-20 2-38 8-50" stroke="#4A2E18" stroke-width="3" fill="none"/><path d="M78 54c-12-6-22-2-24 6 8-4 16-4 24-6zm0 0c10-8 20-6 22 2-8-3-15-3-22-2zm0 0c-3-10 3-16 10-16-3 6-6 10-10 16zm0 0c-8-2-12-10-8-16 2 6 4 10 8 16z" fill="#3D6B2A"/>
    <path d="M0 104c30-6 60-6 100 0v16H0z" fill="#3D6B2A"/>`; },
  east: () => { const [g, d] = sky('#E9845E', '#FFD7A3'); return d + `<rect width="100" height="120" fill="url(#${g})"/><circle cx="50" cy="44" r="14" fill="#FFF1D0"/>
    <path d="M-5 74c20-14 40-14 56-4s34 10 54-4v54H-5z" fill="#7AA25A"/><path d="M-5 90c26-12 56-10 110-2v32H-5z" fill="#4E7A36"/>
    <path d="M4 98c10-3 20-3 30 0M40 100c10-3 20-3 30 0M70 96c8-2 16-2 26 0M10 110c12-3 24-3 36 0M52 112c12-3 26-3 40 0" stroke="#2F5A22" stroke-width="2" stroke-linecap="round" fill="none"/>`; },
  west: () => { const [g, d] = sky('#F3B14D', '#FCE2A6'); return d + `<rect width="100" height="120" fill="url(#${g})"/><circle cx="72" cy="30" r="12" fill="#FFF4D6"/>
    <path d="M14 76V54h8v-6h6v6h8v-8h8v8h8v-6h6v6h8v22z" fill="#A4502C"/><path d="M30 76V64a4 4 0 0 1 8 0v12z" fill="#F3B14D"/>
    <path d="M-5 84c20-10 40-8 56 0s34 6 54-4v44H-5z" fill="#E2A55A"/><path d="M-5 100c30-10 60-8 110 2v18H-5z" fill="#C7813E"/>`; }
});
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
export const navHills = () => `<svg class="hills" viewBox="0 0 400 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0 26C30 26 40 8 72 8s46 20 72 20 40-22 76-22 46 22 72 22 34-18 62-18 30 16 46 18v82H0z" fill="#4E6B2E"/></svg>`;
