/* Жишээ зургууд (хиймэл оюунаар бүтээсэн), бүгд нэг atlas файлд. Ачаалагдахгүй бол доорх SVG зураг харагдана. */
const ATLAS={src:'https://d2ol7oe51mr4n9.cloudfront.net/user_3AdWb7rAewG4oQXfYJ1z4NNFrld/eb08db5c-340b-4b73-8009-a5a14426e5d3.webp',w:3200,h:2820};
const Photo=(()=>{
  const names=['s1','s2','s3','s4','s5','s6','s7','s8','s9','s10','s11','s12','s13','s14','kitchen','bedroom','gerin','meeting'];
  const boxes={hero:[0,1920,1600,900]};
  names.forEach((n,i)=>boxes[n]=[(i%5)*640,Math.floor(i/5)*480,640,480]);
  const svg=(name,alt='')=>`<svg class="photo" viewBox="${boxes[name].join(' ')}" preserveAspectRatio="xMidYMid slice" ${alt?`role="img" aria-label="${alt}"`:'aria-hidden="true"'}><image href="${ATLAS.src}" width="${ATLAS.w}" height="${ATLAS.h}"/></svg>`;
  return {has:n=>n in boxes, svg};
})();
