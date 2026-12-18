import { byId, copyButton, link, loadFlow, params, sms } from './shared';

const heading = byId('h');
loadFlow().then(({ branches, end, theme }) => {
  const branch = branches.find(b => b.key === params.get('b'));
  if (params.has('b') && !branch) throw Error('Unknown branch');
  const action = branch?.end ?? end;
  const actions = byId('a');
  if (action.type === 'text') {
    heading.textContent = 'Text ' + theme.name;
    byId('p').textContent = 'Tap the button to open Messages with the start message ready.';
    actions.append(
      link('Open Messages', sms(action), 'btn primary'),
      copyButton('Copy number', action.number),
      copyButton('Copy message', action.phrase),
    );
  } else if (action.type === 'demo') {
    heading.textContent = theme.name;
    byId('p').textContent = 'This agent isn’t connected to Messages yet.';
  } else {
    heading.textContent = theme.name;
    const next = link(action.label ?? 'Continue', action.url, 'btn primary');
    next.target = '_self';
    actions.append(next);
  }
}).catch(() => { heading.textContent = 'This link is not valid'; });
