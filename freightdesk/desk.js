const el = id => document.getElementById(id);
const zh = new URLSearchParams(location.search).get('lang') === 'zh';
const tr = (en, cn) => zh ? cn : en;
if (zh) {
  document.documentElement.lang = 'zh-CN';
  el('language').href = './';
  const labels = {
    back:'作品首页',views:'实机界面',language:'English',reset:'重新开始',
    intro:'14 件货已到上海，客户这次先提 6 件，剩下 8 件下次来取。你可以在这票模拟业务里办完两次交付。',
    route:'新加坡至上海',cargo:'医疗设备配件，281 公斤，2.4 立方米',a:'监管已放行',b:'承运人已放货',c:'财务已确认信用条件',
    qty:'件数',cancel:'撤回未用额度',logTitle:'交接记录',original:'本地版工作台',
    context:'我希望销售、操作和财务能在同一票委托上交接。AI 编程助手实现了 Windows 本地原型。下面是用模拟数据打开操作工作台时的电脑和手机界面。',source:'演示代码'
  };
  for (const [id, label] of Object.entries(labels)) el(id).textContent = label;
}
const total = 14;
const checks = [...document.querySelectorAll('#checks input')];
const count = el('count');
const bars = Array.from({length: total}, () => document.querySelector('.pieces').appendChild(document.createElement('i')));
let delivered, open, signed, cleared, issue, receipt;
function record(text) {
  el('log').appendChild(document.createElement('li')).textContent = text;
}
function canAct() {
  return !signed && (cleared ? delivered === total || count.checkValidity() : checks.every(box => box.checked));
}
function validate() { el('next').disabled = !canAct(); }
function show() {
  const left = total - delivered - open;
  const full = delivered === total;
  bars.forEach((bar, i) => bar.className = i < delivered ? 'received' : i < delivered + open ? 'released' : '');
  const values = [tr(delivered+' received','已实交 '+delivered+' 件'),tr(open+' released for pickup','待提 '+open+' 件'),tr(left+' on hold','未放行 '+left+' 件')];
  el('numbers').replaceChildren(...values.map(t => Object.assign(document.createElement('b'),{textContent:t})));
  el('checks').hidden = cleared;
  el('amount').hidden = !cleared || full;
  el('cancel').hidden = !open;
  el('next').hidden = signed;
  count.max = open || left;
  count.value = open || (delivered ? left : 6);
  let stage, hint, next;
  if (!cleared) {
    stage = tr('Clear the shipment','核对放行条件');
    hint = tr('Operations has checked the first two conditions. Confirm the credit check for finance.','操作已核对前两项。请代表财务确认信用条件。');
    next = tr('Confirm checks','确认条件');
  } else if (signed) {
    stage = tr('Shipment signed for','整票已签收');
    hint = tr('The customer received all 14 pieces across '+receipt+' receipts.','客户分 '+receipt+' 次收齐了 14 件货。');
  } else if (full) {
    stage = tr('All 14 pieces received','14 件已全部交付');
    hint = tr('The receipts now cover the full shipment. You can sign off.','实交凭证已覆盖全部货物，可以确认整票签收。');
    next = tr('Sign for all 14 pieces','确认整票签收');
  } else if (open) {
    stage = tr('Record the pickup','登记客户实收');
    hint = tr('Enter how many pieces the customer took, up to '+open+'. You can withdraw any unused allowance.','按实际提货件数登记，本次最多 '+open+' 件。没用完的额度可以撤回。');
    next = tr('Record receipt','登记实交');
  } else {
    stage = tr('Issue a release','开具放行单');
    hint = delivered ? tr('The customer still needs '+left+' pieces. Sign-off is available once all 14 are collected.','还差 '+left+' 件。客户收齐 14 件后才能整票签收。') : tr('Start with six pieces. The release tells the warehouse how many the customer may collect.','先放行 6 件。仓库会按放行单上的件数核对客户可提数量。');
    next = tr('Issue release','确认放行');
  }
  el('stage').textContent = stage;
  el('hint').textContent = hint;
  el('next').textContent = next || '';
  validate();
}
function reset() {
  delivered = open = issue = receipt = 0;
  signed = cleared = false;
  checks.forEach(box => box.checked = box.defaultChecked);
  el('log').replaceChildren();
  record(tr('Shanghai warehouse counted 14 pieces.','上海仓库点收 14 件。'));
  show();
}
el('next').onclick = () => {
  if (!canAct()) return;
  const n = count.valueAsNumber;
  if (!cleared) {
    cleared = true;
    record(tr('Operations and finance cleared the shipment.','操作和财务已核对全部条件。'));
  } else if (delivered === total) {
    signed = true;
    record(tr('Customer signed for all 14 pieces.','客户确认整票签收 14 件。'));
  } else if (open) {
    delivered += n;
    open -= n;
    receipt++;
    record('POD-'+receipt+tr(': collected '+n+' of '+total+' under DO-'+issue+'.','：凭 DO-'+issue+' 实提 '+n+' 件，累计 '+delivered+' 件。'));
  } else {
    open = n;
    issue++;
    record('DO-'+issue+tr(': authorised pickup of '+n+'.','：允许提货 '+n+' 件。'));
  }
  show();
};
el('cancel').onclick = () => {
  if (!open) return;
  record('DO-'+issue+tr(': withdrew the remaining allowance of '+open+'.','：撤回剩余 '+open+' 件额度。'));
  open = 0;
  show();
};
el('reset').onclick = reset;
checks.forEach(box => box.onchange = validate);
count.oninput = validate;
reset();
