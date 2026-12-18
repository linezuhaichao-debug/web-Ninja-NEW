'use strict';
// 03 机关工坊。吊牌和球头的轮廓独立于柜体，交互时不移动背景。
const workshop = (() => {
  const swirl = `<svg class="whorl" viewBox="0 0 60 60" aria-hidden="true">
    <circle cx="30" cy="30" r="30" fill="#101328"/>
    <circle cx="30" cy="30" r="26" fill="#124356" stroke="#82fcff" stroke-width="3"/>
    ${[0,120,240].map(a=>`<path transform="rotate(${a} 30 30)" d="M46 16Q32 11 26 19Q21 25 29 31Q15 33 14 23Q17 7 36 10Q42 11 46 16" fill="#86fbff"/>`).join('')}
    <circle cx="30" cy="30" r="4" fill="#53E0B0"/>
  </svg>`;
  const blade = `<g stroke="#101328" stroke-linejoin="round" stroke-width="2">
    <path d="M24 29L49 38L74 29L64 53L74 78L49 68L24 78L34 53Z" fill="#93B8CD"/>
    <path d="M24 29L49 38L74 29L50 53ZM24 78L49 53L74 78L49 68Z" fill="#485C86" stroke="none"/>
    <path d="M26 31L46 40L48 50ZM71 32L62 52L53 53ZM27 75L37 55L46 55Z" fill="#fffef3" stroke="none"/>
    <path d="M50 54L65 54L73 77L50 68L25 78Z" fill="#252C4E" stroke="none"/>
    <circle cx="49" cy="53.5" r="8" fill="#101328" stroke="#FFF2CF"/>
    <circle cx="49" cy="53.5" r="3.5" fill="#485C86" stroke="none"/>
  </g>`;
  const purse = `<g stroke="#101328" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">
    <path d="M42 46Q31 38 36 34Q40 29 46 34Q53 24 59 34Q72 34 58 48Q80 61 69 72Q60 80 40 76Q13 69 42 46Z" fill="#FFCA47"/>
    <path d="M30 61Q36 75 57 71L65 66L69 58Q75 78 48 76Q30 75 30 61Z" fill="#FF9C58" stroke="none"/>
    <path d="M31 60L38 52L44 51L37 60Z M40 35L45 39L41 39Z" fill="#FFF2CF" stroke="none"/>
    <path d="M41 46Q50 43 58 48M49 46L48 52M52 47L58 54M43 43L38 41" fill="none"/>
  </g>`;
  function charm(bag) {
    return `<svg class="charm" viewBox="0 0 100 154" fill="none" stroke-linejoin="round" aria-hidden="true">
      <g stroke="#241523" stroke-width="2.5">
        <path d="M48 101Q35 110 28 143L59 152Q67 123 54 101Z" fill="#981D38"/>
        <path d="M48 101L33 141L40 143L49 113L47 146L56 148L54 113L60 132L54 101Z" fill="#FF503D" stroke="none"/>
        <path d="M43 13Q50 1 59 14L63 20Q75 17 81 28Q94 31 93 46Q101 56 93 68Q91 84 77 87Q72 96 61 94Q49 108 38 94Q24 95 20 85Q4 81 5 65Q-1 52 6 43Q6 28 22 26Q25 18 38 18Z" fill="#FFCA47"/>
        <circle cx="49.5" cy="55" r="38" fill="#FFF2CF" stroke="#aa6228" stroke-width="1.7"/>
        <path d="M13 59A37 37 0 0 1 83 40Q46 11 13 59Z" fill="#fff" stroke="none"/>
        <path d="M44 14L44 8Q49 2 54 8L55 29Q50 35 45 29Z" fill="#FF503D"/>
        <path d="M49 0V18" stroke-width="7" stroke-linecap="round"/>
        <path d="M49 0V18" stroke="#FFCA47" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="50" cy="97" r="6" fill="#FF9C58"/>
        <path d="M42 105L46 99L55 100L58 108L42 108Z" fill="#FF503D"/>
      </g>${bag ? purse : blade}</svg>`;
  }
  const knob = `<svg viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="49" fill="#241523"/>
    <circle cx="50" cy="49" r="46" fill="#fff2cf"/>
    <circle cx="50" cy="49" r="43.5" fill="#891329"/>
    <path d="M8 49A42 42 0 0 1 92 48L80 62L63 55L43 67L24 57L11 65Z" fill="#ec2328"/>
    <path d="M13 39Q23 9 52 9L77 19L57 16L33 28L23 45Z M13 66Q48 107 88 67Q51 119 13 66Z" fill="#FF503D"/>
    <path d="M18 42Q23 14 51 11Q30 15 18 42Z" fill="#fff2cf"/>
    <ellipse cx="42" cy="21" rx="12" ry="8" transform="rotate(-15 42 21)" fill="white"/>
    <circle cx="61" cy="29" r="3" fill="white"/>
  </svg>`;
  return { swirl, knob, charm };
})();
