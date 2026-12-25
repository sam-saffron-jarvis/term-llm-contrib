// Static, hand-drawn SVG. No chat or preference values enter this markup.
export const artwork = `<svg aria-hidden="true" viewBox="0 0 120 85" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="romeo-ivory" x1="0" y1="0" x2="0.25" y2="1" gradientUnits="objectBoundingBox">
        <stop stop-color="#faf8f0"/><stop offset=".55" stop-color="#e9e5d9"/><stop offset="1" stop-color="#c8c1b2"/>
      </linearGradient>
      <linearGradient id="romeo-tan" x1="0" y1="0" x2=".6" y2="1">
        <stop stop-color="#c8ad80"/><stop offset=".5" stop-color="#ac8959"/><stop offset="1" stop-color="#7e6040"/>
      </linearGradient>
      <radialGradient id="romeo-nose" cx=".35" cy=".25" r=".8">
        <stop stop-color="#64605b"/><stop offset=".4" stop-color="#302f2d"/><stop offset="1" stop-color="#171919"/>
      </radialGradient>
      <radialGradient id="romeo-muzzle" cx=".48" cy=".3" r=".75">
        <stop stop-color="#fffdf5"/><stop offset=".6" stop-color="#e9e6dc"/><stop offset="1" stop-color="#c2baaa"/>
      </radialGradient>
      <g id="romeo-ball" stroke-width="1">
        <circle r="8" fill="#cadd37" stroke="#74882f"/>
        <path d="M-6 -5Q2 -4 -3 7M6 5Q-2 4 3 -7" fill="none" stroke="ivory" stroke-width="1.7"/>
      </g>
      <path id="romeo-bone" d="M-9 -3C-15 -12 -21 -3 -16 0C-21 4 -14 11 -9 3H9C15 11 21 4 16 0C21 -4 15 -11 9 -3Z" fill="#fff3d2" stroke="#aa875e"/>
    </defs>
    <ellipse cx="61" cy="82" rx="39" ry="1.5" fill="#000" opacity=".13"/>
    <g class="romeo-bed" stroke="#77767b" stroke-width=".9" stroke-linejoin="round">
      <g class="romeo-bed-cushion">
        <path d="M20 77L18 74L22 72L21 69L27 69Q39 60 65 63Q89 61 101 70L105 70L104 74L108 77L103 79Q89 85 62 83Q34 85 20 80Z" fill="#a6a3aa"/>
        <ellipse cx="63" cy="73" rx="32" ry="6.5" fill="#77757d" stroke="none"/>
        <path d="M23 76Q36 84 63 81Q92 84 104 76" fill="none" stroke="#c7c3c9" stroke-width="4"/>
        <path d="M27 71L30 74L33 71M38 68L40 72L43 69M51 66L52 69M80 68L78 71M93 71L92 74M31 79L33 76M44 81L46 78M74 80L76 77M93 78L95 75" fill="none" stroke="#d0cbd0" stroke-width=".7"/>
      </g>
    </g>
    <g class="romeo-facing" stroke="#79634d" stroke-width="1.05" stroke-linecap="round" stroke-linejoin="round">
      <g class="romeo-awake">
        <!-- Four separately solved limbs; dark far legs sit behind the torso. -->
        <g class="romeo-rig-leg" data-rig-leg="far-hind" fill="none" stroke-linejoin="round">
          <path stroke="#968875" stroke-width="6"/><path stroke="#c9bca7" stroke-width="4.8"/>
          <ellipse rx="3.5" ry="1.7" fill="#c9bca7" stroke="#968875" stroke-width=".6"/>
        </g>
        <g class="romeo-rig-leg" data-rig-leg="far-front" fill="none" stroke-linejoin="round">
          <path stroke="#968875" stroke-width="5.6"/><path stroke="#c9bca7" stroke-width="4.4"/>
          <ellipse rx="3.5" ry="1.7" fill="#c9bca7" stroke="#968875" stroke-width=".6"/>
        </g>
        <path class="romeo-tail" d="M31 49Q22 45 20 33Q19 29 22 29Q25 29 26 35Q29 41 36 44Z" fill="url(#romeo-ivory)"/>
        <path class="romeo-spine" d="M28 47Q35 41 49 44Q63 47 73 40Q80 36 85 44L86 55Q83 63 73 65Q52 69 36 64Q24 61 28 47Z" fill="url(#romeo-ivory)"/>
        <path class="romeo-patch" d="M29 47Q35 42 43 44Q46 48 41 53Q36 57 28 54Z" fill="url(#romeo-tan)" stroke="none"/>
        <path class="romeo-line" d="M43 62Q56 65 68 62" fill="none" stroke="#c5b69e" stroke-width=".8"/>
        <g class="romeo-rig-leg" data-rig-leg="near-hind" fill="none" stroke-linejoin="round">
          <path stroke="#a99c87" stroke-width="6.4"/><path stroke="#eee8db" stroke-width="5.2"/>
          <ellipse rx="3.9" ry="1.8" fill="#eee8db" stroke="#a99c87" stroke-width=".6"/>
        </g>
        <g class="romeo-rig-leg" data-rig-leg="near-front" fill="none" stroke-linejoin="round">
          <path stroke="#a99c87" stroke-width="6"/><path stroke="#eee8db" stroke-width="4.8"/>
          <ellipse rx="3.9" ry="1.8" fill="#eee8db" stroke="#a99c87" stroke-width=".6"/>
        </g>
        <g class="romeo-neck">
        <path d="M74 46Q82 49 90 43L88 38L75 40Z" fill="#258fc7" stroke="#367497"/>
        <g class="romeo-tag">
          <circle cx="85" cy="47" r="2.2" fill="#ebc472" stroke="#ac8544" stroke-width=".7"/>
          <path d="M84.4 46.1h.5q.8 0 .5.6l-.8.2.9 1M84.4 46.1v1.8" fill="none" stroke="#977438" stroke-width=".4"/>
        </g>
        <!-- Soft wedge-shaped head, folded button ear, white blaze and a short scruffy muzzle. -->
        <g class="romeo-head">
          <path d="M73 35Q68 28 73 20Q78 13 88 16Q99 16 101 26L100 31Q109 31 110 36Q111 44 101 47L93 48L89 51L87 48Q75 47 73 35Z" fill="url(#romeo-tan)"/>
          <path d="M87 17Q89 22 87 28L89 31Q100 29 109 35Q114 40 110 45Q108 49 101 50Q96 55 90 52Q82 51 80 45Q77 40 82 35Q85 30 84 26L84 17Z" fill="url(#romeo-muzzle)" stroke="none"/>
          <g class="romeo-ear">
          <path d="M77 19Q70 16 66 22Q65 25 71 34Q73 37 75 34L81 24Q82 21 77 19Z" fill="#59402c"/>
          <path d="M70 22Q73 21 77 23L73 30" fill="none" stroke="#d79b53" stroke-width="1.2"/>
          </g>
          <path d="M91 26Q92 22 96 23Q99 22 102 26M93 24L92 27M98 24L100 27" fill="none" stroke="#d2bd99" stroke-width=".8"/>
          <path class="romeo-grumpy-brow" d="M93 25L99 28" fill="none" stroke="#634229" stroke-width="1.8"/>
          <ellipse class="romeo-bark-mouth" cx="102" cy="44" rx="3.8" ry="3.2" fill="#49312d" stroke="#79634d"/>
          <g class="romeo-eye">
            <ellipse cx="96" cy="29" rx="1.8" ry="2" fill="#302b27" stroke="none"/>
            <circle cx="96.5" cy="28.4" r=".55" fill="#fff8e9" stroke="none"/>
          </g>
          <path d="M105 33Q113 31 114 35Q115 39 109 40Q104 38 105 33Z" fill="url(#romeo-nose)" stroke="#3f3d38" stroke-width=".55"/>
          <path d="M107 34L109 34" stroke="#89807a" stroke-width=".7"/>
          <g class="romeo-tongue">
            <path d="M96 42Q101 46 108 41Q108 49 101 51Q97 49 96 42Z" fill="#46302d" stroke="#756052" stroke-width=".5"/>
            <path d="M100 45Q104 43 106 46L109 52Q110 56 106 57Q101 56 100 51Z" fill="#ce8490" stroke="#a36a73" stroke-width=".5"/>
            <path d="M103 46Q103 51 106 54" fill="none" stroke="#ac6977" stroke-width=".5"/>
          </g>
          <path d="M95 41Q100 45 107 41" fill="none" stroke="#76604e" stroke-width=".85"/>
          <path d="M83 36Q80 37 78 40M85 40Q80 42 79 46M88 44Q85 49 85 52M92 46Q91 52 93 55M99 47Q98 52 100 54M101 39Q108 39 112 43M100 36Q107 34 112 37" fill="none" stroke="#b9b1a2" stroke-width=".5"/>
          <path d="M83 38Q79 41 78 44M88 43Q83 47 83 51M95 47Q96 52 94 55M104 41Q109 43 110 47M101 45Q103 49 102 52M86 19L86 29" fill="none" stroke="#faf8ed" stroke-width=".6"/>
          <use class="romeo-held" href="#romeo-ball" x="104" y="47"/>
          <g class="romeo-paper" transform="translate(103 46) rotate(-16)" stroke-width=".8">
            <rect x="-15" y="-5" width="30" height="11" rx="3" fill="#f5f1e6" stroke="#716858"/>
            <ellipse cx="13" cy=".5" rx="3.5" ry="5.5" fill="#d9d6cb"/>
            <path d="M14 -2Q11 -3 12 2Q14 5 14 1M-12 -2H-4M-11 1H-6M4 -2H9M4 1H8" stroke="#76736a" fill="none"/>
            <path d="M0 -5V6" stroke="#c45738" stroke-width="3.5"/>
          </g>
        </g>
        </g>
        <g class="romeo-soil" fill="#986333" stroke="none">
          <path d="M50 81Q56 74 65 78Q72 71 81 78L88 81Z"/>
          <circle cx="59" cy="77" r="2.3"/><circle cx="65" cy="78" r="1.7"/><circle cx="56" cy="78" r="1.5"/>
          <use href="#romeo-bone" x="90" y="74"/>
        </g>
        <path class="romeo-line" d="M43 47Q49 48 51 53M50 47Q57 50 57 55M60 47Q66 48 69 53M47 57Q50 61 49 65M56 58Q61 63 59 66M73 49Q79 51 80 57" fill="none" stroke="#f7f4e9" stroke-width=".65"/>
      </g>
      <g class="romeo-asleep">
        <g class="romeo-nap-body">
          <path d="M25 72Q20 60 32 53Q43 47 58 51Q73 53 79 65L85 76Q74 82 54 81L35 81Q27 80 25 72Z" fill="url(#romeo-ivory)"/>
          <path d="M27 58Q33 51 43 52Q49 56 43 62Q36 65 25 64Z" fill="url(#romeo-tan)" stroke="none"/>
          <path d="M47 62Q35 58 30 66Q24 76 39 78Q45 79 51 77" fill="none" stroke="#c6b79f" stroke-width="5"/>
          <path d="M47 61Q35 57 30 65Q25 73 35 75" fill="none" stroke="#f9f2e5" stroke-width="4"/>
          <path class="romeo-sleep-paw" d="M60 75Q69 72 83 75Q87 76 86 80L62 81Z" fill="#f5eddf"/>
          <path d="M68 64L73 74L81 70L76 60Z" fill="#258fc7" stroke="#367497"/>
          <path d="M72 61Q78 53 88 57Q96 59 97 68L103 72Q105 79 96 80L82 79Q71 77 70 70Z" fill="url(#romeo-tan)"/>
          <path d="M88 58Q91 62 89 69Q96 68 102 73Q106 78 100 80Q94 83 89 79Q82 80 81 75Q79 71 85 68L85 66Z" fill="url(#romeo-muzzle)" stroke="none"/>
          <path d="M87 73Q81 72 79 77M89 77L86 81M93 78L94 82M97 77Q101 78 103 81" fill="none" stroke="#f6f3e9" stroke-width=".55"/>
          <path class="romeo-sleep-ear" d="M77 59Q70 57 67 62Q67 68 75 73Q78 73 81 65Z" fill="#59402c"/>
          <path d="M71 62L75 67" stroke="#cf914c" fill="none"/>
          <path d="M87 68Q90 71 93 68" fill="none" stroke="#514436" stroke-width="1.2"/>
          <path d="M99 71Q105 70 105 73Q105 76 101 77L98 74Z" fill="#36312e" stroke="none"/>
          <path d="M92 75L94 76M73 79L76 79" fill="none" stroke="#b8a68d" stroke-width=".7"/>
        </g>
      </g>
    </g>
    <g class="romeo-asleep romeo-zzz" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.3">
      <path d="M91 46h5l-5 5h5"/><path d="M101 36h4l-4 4h4" opacity=".65"/>
    </g>
    <!-- A brief, non-graphic bedtime habit: planted paws and moving hindquarters. -->
    <g class="romeo-bedtime" stroke="#79634d" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
      <path d="M36 51Q32 62 37 70L35 78Q32 82 40 81L44 79L44 65L45 52Z" fill="#c9bca7"/>
      <path d="M28 52Q24 63 29 70L26 78Q24 82 33 81L36 78L36 66L39 53Z" fill="url(#romeo-ivory)"/>
      <g class="romeo-hips">
        <path d="M30 48Q19 41 22 30Q25 28 26 34Q29 40 36 42" fill="url(#romeo-ivory)"/>
        <path d="M27 44Q34 36 49 39L71 45Q80 47 81 57L74 63Q61 63 47 59Q27 64 25 53Z" fill="url(#romeo-ivory)"/>
        <path d="M29 43Q38 38 45 40L44 49Q36 55 26 51" fill="url(#romeo-tan)" stroke="none"/>
        <path d="M47 44L50 46M51 44L54 46M46 56L50 57" fill="none" stroke="#c4b69f" stroke-width=".7"/>
      </g>
      <!-- Forepaws stay braced against the cushion, not stepping like the walking gait. -->
      <path d="M68 53L73 64L81 68Q83 71 77 71L71 69L61 57" fill="#dfd3c0"/>
      <path d="M73 55L78 67L87 70Q91 74 83 74L76 72L67 60" fill="url(#romeo-ivory)"/>
      <path d="M82 72L83 74M85 72L86 74" stroke="#ad9d89" stroke-width=".6"/>
      <path d="M68 46Q76 51 84 47L84 51Q77 57 69 51Z" fill="#258fc7" stroke="#367497"/>
      <g class="romeo-bedtime-head">
        <path d="M70 37Q68 27 78 24Q91 21 96 33L96 40L103 46Q104 54 94 56L79 52Q70 49 70 37Z" fill="url(#romeo-tan)"/>
        <path d="M85 25Q89 28 85 39Q96 38 103 47Q108 53 101 55Q96 62 88 58Q80 61 78 52Q74 47 81 40L84 37Z" fill="url(#romeo-muzzle)" stroke="none"/>
        <path d="M85 47Q79 48 77 52M86 52Q81 56 82 60M91 55Q89 59 91 63M97 54Q99 59 96 61M100 47Q105 48 107 52" fill="none" stroke="#f6f3e9" stroke-width=".55"/>
        <path d="M77 27Q65 23 64 32Q66 40 74 42L81 32Z" fill="#59402c"/>
        <path d="M69 30L75 35" fill="none" stroke="#967047"/>
        <path d="M88 38Q90 40 93 38" fill="none" stroke="#42372d" stroke-width="1.2"/>
        <path d="M98 46Q105 44 106 48Q105 52 100 52L97 49Z" fill="#35312e" stroke="none"/>
        <path d="M84 46L79 49M86 50L83 55M90 53L89 58M94 54L94 57M97 43L101 45" fill="none" stroke="#b7a993" stroke-width=".65"/>
        <path d="M85 37L87 33L89 35L91 32L92 35L95 35" fill="none" stroke="#d8bf94" stroke-width="1.3"/>
      </g>
    </g>
    <!-- Front-facing sit and paws-up greeting, drawn from Romeo's sofa portraits. -->
    <g class="romeo-upright" stroke="#79634d" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
      <path d="M43 75Q29 77 31 70Q32 68 34 72L45 72" fill="url(#romeo-ivory)"/>
      <path d="M46 53Q37 64 41 76L38 79Q38 82 50 81L72 81Q85 82 82 78L78 75Q81 61 73 53Z" fill="#ddd2bf"/>
      <g class="romeo-upright-chest">
        <path d="M48 37Q42 44 45 53Q42 59 45 64Q43 71 51 74Q63 80 74 72Q79 68 76 60Q79 54 75 50Q77 43 71 37Z" fill="url(#romeo-ivory)"/>
        <path d="M48 47Q44 53 44 58M51 49Q47 55 47 62M55 50Q52 57 53 65M62 51Q58 59 60 69M68 49Q71 56 69 64M74 48Q79 54 77 61M48 65Q46 71 50 75M66 66Q65 73 68 75" fill="none" stroke="#f7f4e9" stroke-width=".65"/>
        <path d="M49 42Q60 47 72 41L71 45Q60 50 49 46Z" fill="#258fc7" stroke="#367497"/>
        <circle cx="61" cy="48" r="2.1" fill="#ebc472" stroke="#ac8544" stroke-width=".6"/>
        <path d="M51 50L54 55L55 52M65 52L63 58L67 55M56 62L58 66L61 62M69 63L68 67" fill="none" stroke="#bfb29f" stroke-width=".65"/>
      </g>
      <g class="romeo-ground-paws" fill="url(#romeo-ivory)">
        <path class="romeo-leg-l" d="M48 56L47 75Q43 78 46 81L55 81L56 77L55 58"/>
        <path d="M66 58L66 77L65 80Q68 83 77 81L77 78L73 75L73 56"/>
        <path d="M49 79v2M52 79v2M69 79v2M72 79v2" stroke="#ad9d89" stroke-width=".6"/>
      </g>
      <g class="romeo-raised-paws" fill="url(#romeo-ivory)">
        <path class="romeo-paw-l" d="M48 57Q38 56 38 45Q35 41 39 39Q45 36 48 42L52 47L55 51Q54 56 48 57Z"/>
        <path d="M68 54Q66 49 73 43Q74 37 79 39Q85 40 83 45Q81 56 74 57Z"/>
        <path d="M39 41L40 44M42 40L43 43M78 41L77 44M81 42L80 45" stroke="#a39380" stroke-width=".65"/>
        <path d="M43 47Q45 45 47 48M75 48Q77 45 79 47" fill="none" stroke="#b6a390" stroke-width="1.2"/>
      </g>
      <g class="romeo-front-head" id="romeo-face-art">
        <path d="M43 22C42 15 48 10 55 11Q61 8 68 12C78 12 81 19 79 27L78 34Q74 45 62 47Q48 46 44 36Z" fill="url(#romeo-tan)" stroke="#95816a" stroke-width=".65"/>
        <path class="romeo-ear-l" d="M48 16Q41 11 38 16Q35 22 40 29Q43 32 46 27L50 20Z" fill="#4b3a2c" stroke="#6e5840" stroke-width=".65"/>
        <path class="romeo-ear-r" d="M73 16Q79 11 83 18Q86 25 81 32Q78 34 76 28L71 21Z" fill="#49392c" stroke="#6e5840" stroke-width=".65"/>
        <path d="M40 17Q39 23 43 27M80 18Q83 24 79 29" fill="none" stroke="#947550" stroke-width=".65"/>
        <path d="M59 13Q61 11 62 15L61 25L64 32Q72 30 77 36Q81 43 76 47Q72 53 64 53Q56 55 49 50Q42 45 44 38Q47 31 56 31L59 24Z" fill="url(#romeo-muzzle)" stroke="none"/>
        <path d="M60 28Q61 29 60.5 31" fill="none" stroke="#c5a8a0" stroke-width=".8"/>
        <path d="M48 25Q52 22 56 26Q52 29 48 27Z M66 26Q70 22 74 25L74 27Q70 29 66 26Z" fill="#514333" stroke="none"/>
        <g class="romeo-eye" stroke="none">
          <ellipse cx="52.5" cy="26" rx="1.8" ry="1.6" fill="#201f1b"/><ellipse cx="70.2" cy="26" rx="1.8" ry="1.6" fill="#201f1b"/>
          <circle cx="53" cy="25.5" r=".4" fill="#e5dccc"/><circle cx="70.7" cy="25.5" r=".4" fill="#e5dccc"/>
        </g>
        <!-- Curved, overlapping hair follows the brow and fans out from the nose. -->
        <g fill="none" stroke-linecap="round" stroke-width=".55" stroke="#d5c3a4">
          <path d="M55 17Q50 18 46 23M56 19Q50 20 47 25M55 21Q52 20 49 23M58 16Q55 20 55 23M65 17Q70 17 75 23M65 20Q71 19 75 25M68 22Q72 21 76 25M63 15Q65 19 65 23"/>
          <path d="M49 15Q45 18 44 23M72 15Q77 19 77 24M48 29Q44 33 43 38M75 29Q79 33 80 38"/>
        </g>
        <g fill="none" stroke-linecap="round" stroke-width=".5" stroke="#faf8ed">
          <path d="M60 15Q61 20 59 26M62 17L61 28M57 30Q49 29 44 36M55 33Q48 32 42 40M54 36Q46 35 42 43M54 39Q47 39 44 47M57 43Q50 43 48 51M60 45Q55 47 55 53M64 45Q65 50 63 54M67 43Q73 46 72 52M69 40Q78 42 80 47M69 36Q78 35 82 41M67 33Q75 31 79 35"/>
        </g>
        <g fill="none" stroke="#b5ac9c" stroke-width=".45">
          <path d="M55 35Q48 35 45 39M54 39Q48 41 47 45M58 44L55 49M64 45L66 51M68 41Q74 43 76 47M69 36Q75 35 79 39"/>
        </g>
        <path class="romeo-grumpy-brow" d="M48 22L55 25M67 25L74 22" fill="none" stroke="#634c36" stroke-width="1.2"/>
        <g class="romeo-neutral-mouth" fill="none" stroke="#75695c" stroke-width=".7">
          <path d="M61 40v3Q57 46 54 43M61 43Q65 46 68 43"/>
        </g>
        <g class="romeo-content-smile">
          <path d="M53 41Q61 46 69 41Q67 49 61 49Q55 48 53 41Z" fill="#463b34" stroke="#968572" stroke-width=".55"/>
          <path d="M56 44Q61 46 66 44" fill="none" stroke="#d5cbbb" stroke-width="1.1"/>
          <path d="M58 48Q61 46 64 48" fill="none" stroke="#bc8b91" stroke-width=".8"/>
        </g>
        <g class="romeo-front-pant">
          <path d="M54 41Q61 46 69 40Q70 50 62 53Q55 51 54 41Z" fill="#44312e" stroke="#756052" stroke-width=".6"/>
          <path d="M59 45Q64 44 66 47L67 54Q66 58 62 57Q57 55 59 45Z" fill="#ce8490" stroke="#a36a73" stroke-width=".5"/>
          <path d="M62 47L63 54" fill="none" stroke="#ac6977" stroke-width=".5"/>
        </g>
        <g class="romeo-yawn-mouth">
          <path d="M55 39Q61 36 68 40Q71 47 67 56Q61 62 56 55Q51 47 55 39Z" fill="#382627" stroke="#92816d" stroke-width="1.6"/>
          <path d="M57 51Q61 46 65 51L66 56Q61 59 57 55Z" fill="#bc7885" stroke="none"/>
          <path d="M56 42L57 46L58 42M65 42L66 46L67 42M57 54L59 56M64 56L66 54" fill="#e0d5bc" stroke="#e0d5bc" stroke-width=".65"/>
          <path d="M53 43Q49 49 54 55M70 43Q74 50 69 56M57 58L56 61M65 59L66 61" fill="none" stroke="#e9e3d6" stroke-width=".75"/>
        </g>
        <path d="M55 33Q61 30 67 33Q69 36 65 39Q61 42 56 38Q53 36 55 33Z" fill="url(#romeo-nose)" stroke="#3f3d38" stroke-width=".55"/>
        <path d="M56 35Q58 34 59 36M63 36Q65 34 66 35" fill="none" stroke="#151718" stroke-width="1"/>
        <path d="M58 32.9Q61 32 63 32.8" fill="none" stroke="#88827a" stroke-width=".45"/>
        <!-- Accessories stay with the head, and only appear for occasional greetings. -->
        <g class="romeo-hat romeo-hat-wood" transform="rotate(-8 61 12)">
          <ellipse cx="61" cy="12" rx="25" ry="5.8" fill="#b99760" stroke="#987849" stroke-width=".65"/>
          <ellipse cx="61" cy="10.5" rx="24" ry="5.6" fill="#dfc38d" stroke="#bea16e" stroke-width=".6"/>
          <path d="M41 10Q55 5 76 9M44 12Q62 8 81 11M50 14Q65 11 74 13" fill="none" stroke="#c8a772" stroke-width=".7"/>
        </g>
        <g class="romeo-hat romeo-hat-melon">
          <path d="M39 17Q39 0 61 1Q82 1 84 17Q63 23 39 17Z" fill="#8caa50" stroke="#657d39" stroke-width=".8"/>
          <path d="M42 16Q46 6 53 3L50 9L47 12L46 18M53 19L56 11L55 8L59 2M65 2L63 8L66 12L65 20M71 4L74 8L73 12L78 18" fill="none" stroke="#3e5832" stroke-width="2.4"/>
          <path d="M40 17Q61 22 83 17" fill="none" stroke="#ddd0a5" stroke-width="1.3"/>
        </g>
      </g>
    </g>
    <!-- Awake, chin-on-paws flop before the deeper curled-up sleep. -->
    <g class="romeo-flopped" stroke="#79634d" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
      <g class="romeo-nap-body">
        <path d="M26 69Q18 51 38 48L44 46L46 49Q66 47 76 60L89 73L86 78L30 79Z" fill="url(#romeo-ivory)"/>
        <path d="M26 55Q31 49 41 49L43 56Q36 62 25 61" fill="url(#romeo-tan)" stroke="none"/>
        <path d="M29 69Q16 71 18 62" fill="none" stroke="#e3d9c8" stroke-width="5"/>
        <path d="M67 73Q80 70 90 74L101 77Q105 82 96 81L68 81Z" fill="#eee4d3"/>
        <path d="M46 74Q59 70 74 75L82 78Q85 82 76 81L46 81Z" fill="#faf3e6"/>
        <path d="M54 62L62 69L76 64L73 58Z" fill="#258fc7" stroke="#367497"/>
        <path d="M55 60Q57 48 71 49Q85 49 88 59L93 69Q91 76 78 77L62 73Q55 70 55 60Z" fill="url(#romeo-tan)"/>
        <path d="M70 50Q73 54 72 61Q85 60 92 68Q97 73 89 76Q85 82 78 77Q70 80 66 73Q60 73 62 67Q63 63 68 61Z" fill="url(#romeo-muzzle)" stroke="none"/>
        <path d="M70 66Q64 66 60 70M71 70Q65 73 65 77M77 73Q74 77 75 81M82 74Q85 78 82 81M87 72Q91 74 93 77" fill="none" stroke="#f6f3e9" stroke-width=".55"/>
        <path d="M61 52Q51 48 49 55Q49 61 59 66L66 56Z" fill="#59402c"/>
        <path d="M54 54L60 59" fill="none" stroke="#967047"/>
        <ellipse class="romeo-open-eye" cx="78" cy="61" rx="2.1" ry="1.45" fill="#302b27" stroke="none"/>
        <path d="M75 61Q78 63 81 61" fill="none" stroke="#42372d" stroke-width="1.3"/>
        <path d="M86 67Q94 65 95 69Q94 73 89 73L85 70Z" fill="#35312e" stroke="none"/>
        <path d="M69 68L72 69M76 71L78 72M46 55L49 58M51 55L54 59M72 79v2M76 79v2M95 79v2" fill="none" stroke="#b7a993" stroke-width=".65"/>
      </g>
    </g>
    <!-- On his back: hind legs splayed, wrists folded, cheek resting on the bed. -->
    <g class="romeo-bellyup" stroke="#93816c" stroke-width=".85" stroke-linecap="round" stroke-linejoin="round">
      <ellipse cx="63" cy="78.5" rx="42" ry="2.6" fill="#433833" opacity=".22" stroke="none"/>
      <g class="romeo-belly-breathe">
        <!-- Far limbs are behind the rump and ribcage. -->
        <path d="M32 70Q20 73 12 64Q9 61 8 65Q11 78 30 76" fill="url(#romeo-ivory)"/>
        <path d="M31 63Q24 55 24 48L18 45Q14 44 16 40Q18 37 23 40L30 43Q32 44 33 51L41 59" fill="#dbd2c2"/>
        <path d="M17 42L20 43M20 40L22 42" stroke="#ac9983" fill="none"/>
        <path d="M63 59Q65 47 61 42Q56 41 57 37Q58 34 63 35Q69 36 71 42Q75 50 73 58" fill="#d9cdb9"/>
        <path d="M58 38L61 39M61 36L63 38" stroke="#a89783" fill="none"/>
        <path d="M24 66Q24 56 34 53Q41 51 47 53Q54 54 60 51Q68 47 76 51L86 56L88 72Q80 80 67 79Q54 81 42 79Q27 79 24 66Z" fill="url(#romeo-ivory)"/>
        <path d="M26 66Q24 59 32 55Q37 55 36 60Q30 61 31 68Z" fill="url(#romeo-tan)" stroke="none"/>
        <path d="M32 63Q33 55 43 55Q56 57 64 53Q71 54 70 61Q66 69 58 71Q44 75 34 70Z" fill="#e6ccc4" stroke="none"/>
        <g fill="#a49792" opacity=".72" stroke="none">
          <path d="M37 59Q41 55 44 58Q45 62 41 63Q37 63 37 59M49 65Q49 61 54 62Q57 66 53 68Q50 69 49 65M60 57Q64 55 65 59Q64 62 61 61Z"/>
          <ellipse cx="46" cy="69" rx="2.1" ry="1.5"/><ellipse cx="52" cy="58" rx="1.5" ry="1.1"/><ellipse cx="59" cy="66" rx="1.9" ry="1.4"/>
        </g>
        <!-- Near haunch and the underside of a relaxed back paw. -->
        <path d="M39 74Q36 64 29 61L24 57L22 52Q21 48 17 49Q13 50 14 55Q14 61 20 64L26 71Q31 77 39 74" fill="url(#romeo-ivory)"/>
        <g fill="#92736a" stroke="none" transform="rotate(-30 18 54)">
          <ellipse cx="18" cy="56" rx="2.5" ry="2"/><circle cx="16" cy="52.5" r="1"/><circle cx="18.5" cy="51.6" r="1"/><circle cx="21" cy="52.6" r="1"/>
        </g>
        <path d="M44 74l4 2M52 72l4 2M59 71l5 2M69 69l5 2" fill="none" stroke="#fffaf0"/>
        <path d="M72 51Q79 62 71 76L77 77Q84 63 78 51Z" fill="#258fc7" stroke="#367497"/>
        <circle cx="73" cy="71" r="2.4" fill="#e9bd64" stroke="#b08645"/>
        <g class="romeo-loose-paws">
          <g transform="translate(-4 0)">
            <path d="M76 66Q79 57 76 49Q75 45 70 44L61 43Q57 43 56 47Q55 51 59 52Q62 53 65 50L68 51Q66 59 67 62Q68 66 72 67" fill="url(#romeo-ivory)"/>
            <path d="M56.8 47L60 47.5M57.5 50L60.5 50M68 51L70 52" fill="none" stroke="#b59d89"/>
          </g>
        </g>
      </g>
      <!-- This cheek stays put when the belly wiggles. Ears fall towards the cushion. -->
      <path d="M93 65Q107 66 114 75Q116 79 110 79L94 78Z" fill="#563c2d"/>
      <path d="M81 58Q83 48 94 48Q105 47 109 58Q112 69 106 75Q101 81 90 79Q81 79 78 69Z" fill="url(#romeo-tan)"/>
      <path d="M94 50Q96 43 103 44Q109 45 112 54Q113 59 108 57L99 54Z" fill="#51372b" stroke="#604331"/>
      <path d="M100 47Q106 47 109 53" fill="none" stroke="#b98050"/>
      <path d="M109 61Q102 60 96 61Q92 58 88 55Q84 53 80 55Q74 57 75 64L74 66L76 66Q73 70 78 74L78 76L81 75Q87 81 94 76Q100 73 95 65Q102 64 109 64Z" fill="url(#romeo-muzzle)" stroke="none"/>
      <path d="M95 52Q90 54 93 58M98 68Q94 71 98 74" fill="none" stroke="#443228" stroke-width="1.65"/>
      <path d="M96 51L99 53M101 67L103 71M88 75L87 78M85 75L82 77M82 72L78 74M81 57L78 56M79 59L76 58" fill="none" stroke="#fff7e9"/>
      <path d="M84 63L81 64M80 58Q75 64 83 70Q80 67 82 64Q79 62 80 58Z" fill="#51352e" stroke="#72503f"/>
      <path d="M79 62Q73 62 74 66Q75 69 81 66Z" fill="#dc8d8d" stroke="#b06b69"/>
      <path d="M86 58Q90 58 89 63Q89 67 86 67Q83 66 82 62Q82 59 86 58Z" fill="url(#romeo-nose)" stroke="#473c33"/>
      <path d="M86 59.5L87.5 61" fill="none" stroke="#aaa59f"/>
      <path d="M90 55L89 53M84 56L82 54M89 70L88 73M92 69L92 72" stroke="#c2b3a1"/>
    </g>
    <g class="romeo-cloud" fill="#fffdf5" stroke="#9e9c93" stroke-width=".8">
      <circle cx="78" cy="49" r="2"/><circle cx="71" cy="42" r="3"/>
      <path d="M42 34C28 36 24 20 34 16C32 5 46 2 51 7C60 -1 72 5 72 12C86 15 81 32 73 32C69 40 60 39 56 36Q48 41 42 34Z"/>
      <use href="#romeo-ball" x="55" y="21"/><use href="#romeo-bone" x="55" y="21"/>
      <g fill="#b56837" stroke="#86402a">
        <path d="M57 30C37 36 35 11 46 10C55 9 53 19 47 17C42 25 56 23 57 30Z"/>
        <path d="M52 30Q49 24 58 19L58 11L62 14Q73 19 64 21L61 23L65 24L61 26L64 30Z"/>
        <circle cx="63" cy="17" r="1" fill="#241b15"/>
      </g>
    </g>
  </svg><span class="romeo-reaction" aria-hidden="true"></span>`;

export const props = `<svg class="romeo-ball" hidden aria-hidden="true" viewBox="-9 -9 18 18"><use href="#romeo-ball"/></svg>
<svg class="romeo-visitor" hidden aria-hidden="true" viewBox="-12 -12 24 24">
  <g class="romeo-butterfly" stroke="#503b39" stroke-width="1.3" stroke-linejoin="round">
    <path d="M0 0C-12 -17 -14 1 -6 2C-12 7 -4 12 0 3C4 12 12 7 6 2C14 1 12 -17 0 0Z" fill="#ffa44a"/>
    <path d="M0 6V-2L-3 -6M0 -2L3 -6" fill="none"/>
    <path d="M-7 -3L-5 -1M7 -3L5 -1" stroke="#fff9d2"/>
  </g>
  <g class="romeo-ladybird" fill="#2f2925">
    <circle cy="-3" r="4"/><circle cy="2" r="6" fill="#eb5242" stroke="#522522"/>
    <path d="M0 -4V8" stroke="#522522"/><circle cx="-3" cy="1" r="1.4"/><circle cx="3" cy="4" r="1.4"/>
  </g>
</svg>`;
