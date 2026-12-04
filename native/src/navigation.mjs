// Only a navigation request is accepted. Deep links never import data or start a workout.
export function isTrainingLink(value) {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.protocol === 'satzkraft:' && url.hostname === 'training'
      && ['', '/'].includes(url.pathname)
      && !url.username && !url.password && !url.port && !url.search && !url.hash;
  } catch { return false; }
}

export async function bindTrainingLinks(appPlugin, openTraining, {
  now = Date.now, isReady = () => true, schedule = setTimeout
} = {}) {
  let lastDelivery = -Infinity, pendingUntil = null, timer = null;
  const attempt = () => {
    if (pendingUntil === null) return;
    if (!isReady()) {
      // Only bootstrap is retried. User dialogs, drafts and recovery guards are
      // handled once by openTraining and are never dismissed by a delayed retry.
      if (now() >= pendingUntil) { pendingUntil = null; return; }
      if (timer === null) timer = schedule(() => { timer = null; attempt(); }, 50);
      return;
    }
    pendingUntil = null;
    openTraining();
  };
  const receive = ({ url } = {}) => {
    if (!isTrainingLink(url)) return;
    const time = now();
    // A cold launch can arrive both as retained appUrlOpen and getLaunchUrl.
    if (time - lastDelivery < 1000) return;
    lastDelivery = time;
    pendingUntil = time + 5000;
    attempt();
  };
  await appPlugin.addListener('appUrlOpen', receive);
  const launch = await appPlugin.getLaunchUrl();
  if (launch) receive(launch);
}
