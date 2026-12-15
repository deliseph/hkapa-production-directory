let seed=44,rand=()=>((seed=seed*16807%2147483647)/2147483647)
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
module.exports=`<svg aria-hidden="true" preserveAspectRatio="xMidYMax slice" viewBox="0 0 940 300" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#c8e1ff"/><stop offset="1" stop-color="#f3faff"/></linearGradient></defs><path fill="url(#sky)" d="M0 0H940V300H0z"/>
<g fill="white" opacity=".83">${[[235,119],[387,60],[735,103],[842,42],[94,158]].map(([x,y])=>`<path transform="translate(${x} ${y})" d="M-70 0Q-65 -8 -41 -8Q-36 -22 -14 -19C-8 -53 41 -47 43 -16Q68 -20 74 -6L111 0Z"/>`).join('')}</g>
<path fill="#b3d1f5" d="M0 240L150 179L202 185L336 119L424 159L515 129L662 180L797 93L848 119L940 84V300H0Z"/>
<path fill="#94bbe9" d="M0 260L238 173L300 191L419 148L615 211L690 182L828 128L880 144L940 119V300H0Z"/>
${repeat(76,i=>{let h=rand()*64+15;return `<rect x="${i*13}" y="${235-h}" width="17" height="${h}" fill="#7fa8da"/>`})}
<g fill="#497fbd">
${repeat(32,i=>{let h=rand()*72+20;return `<g transform="translate(${i*31} ${238-h})"><rect width="29" height="${h}"/><rect x="3" y="-6" width="18" height="8"/><path fill="#6295ce" d="M0 0H9V${h}H0Z"/>${repeat(Math.floor(h/8),j=>`<path stroke="#a1c6ee" d="M12 ${j*8+4}h13"/>`)}</g>`})}
<g transform="translate(533 0)"><path d="M0 230V76L32 101V131L49 146V230Z" fill="#254e92"/><path d="M0 76L32 101L0 132L32 164L0 196Z" fill="#629be0"/><path stroke="#d5ebff" stroke-width="2" fill="none" d="M0 230L32 196L0 164L32 132L0 101M0 196L32 164L0 132L32 101L0 76V230M32 101V230L49 196L32 164L49 146M6 81V47M15 89V53"/></g>
<path fill="#3466a9" d="M694 233V102L700 79L707 68H725L732 79L738 102V233Z"/>
${repeat(7,i=>`<path stroke="#acd3ff" stroke-width="2" d="M${698+6*i} 228V${74+Math.abs(i-3)*9}"/>`)}
<path d="M422 232V136L453 122V232M623 232V128H658V232" fill="#315f9e"/>
${repeat(14,i=>`<path stroke="#85b0df" d="M426 ${141+i*6}h23 M627 ${133+i*7}h26"/>`)}
<path fill="#234f8b" d="M0 223L339 211L461 225L598 211L712 218L792 199L940 213V250H0Z"/>
<path fill="#93c4f3" d="M0 234H940V300H0Z"/>
${repeat(90,i=>`<rect x="${rand()*940}" y="${235+rand()*65}" height="${rand()*3}" width="${rand()*95}" fill="${i%2?'#b8dbfd':'#78ade3'}"/>`)}
<path fill="#e5f3ff" d="M480 232Q536 223 574 196Q582 209 643 216L616 231Z"/><path d="M507 233L580 214L638 229Z" fill="#315f9e"/>
<g transform="translate(373 263)"><path fill="#193f77" d="M-50 -10L-26 -4H29L46 -10L34 3H-33Z"/><path stroke="#234677" stroke-width="2" d="M0 0V-97M26 0V-70M-29 0V-64"/>
${[[0,1],[28,.71],[-30,.6]].map(([x,h])=>`<g transform="translate(${x} -9) scale(${h})"><path fill="#ce514a" d="M-23 -71L5 -86Q20 -45 11 -5H-22Q-13 -46 -23 -71"/>${repeat(5,i=>`<path stroke="#973e41" d="M-18 ${-66+i*14}l${28+i} ${-10+i*2}"/>`)}</g>`).join('')}</g></g>
<path fill="#32649b" d="M940 202L776 236L710 243L940 251Z"/>
<g stroke="#3c6397" stroke-linecap="round" stroke-width="2" fill="none">${[[327,75],[351,94],[386,69],[635,54]].map(([x,y])=>`<path d="M${x} ${y}q7 0 10 6q2 -6 10 -8"/>`).join('')}</g></svg>`
