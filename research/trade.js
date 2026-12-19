function guarantee(p){
  const k=Math.min(p,1-p);
  return Math.min(2/3,(1+k+Math.sqrt(1+2*k-k*k))/4);
}
const bias=document.querySelector('#bias');
function draw(){
  const p=bias.valueAsNumber/300,g=guarantee(p), x=54+460*p, y=211-960*(g-.5);
  document.querySelector('#dot').setAttribute('cx',x);
  document.querySelector('#dot').setAttribute('cy',y);
  document.querySelector('#guide').setAttribute('d','M'+x+' 211 V'+y+' H54');
  document.querySelector('#chance').textContent=(100*p).toFixed(1)+'%';
  document.querySelector('#guarantee').textContent=(100*g).toFixed(2)+'%';
  bias.setAttribute('aria-valuetext',(100*p).toFixed(1)+' percent');
  document.querySelector('#readout').textContent=g===2/3?'The full two-thirds guarantee holds across the flat section.':p===1||p===0?'One side always proposes. The guarantee falls to one half.':'Move towards a fair coin to raise the guarantee.';
}
bias.addEventListener('input',draw);
document.querySelectorAll('[data-bias]').forEach(b=>b.addEventListener('click',()=>{bias.value=b.dataset.bias;draw()}));
draw();
