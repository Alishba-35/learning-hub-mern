// "Operators & Conditions" lesson ke "Run demo" / "Clear" buttons.
// Har card ka output yahan asli JavaScript se banta hai (database ke text ko eval nahi karte).
const show = (rows) => rows.map(([label, value]) => `${label} => ${typeof value === 'string' ? `'${value}'` : value}`).join('\n');

const demos = {
  'card-arithmetic': () => {
    const x = 10, y = 5;
    let a = 10;
    const b = 5;
    return show([
      ['x + y', x + y], ['x - y', x - y], ['x * y', x * y], ['x / y', x / y], ['x % y', x % y], ['x ** 2', x ** 2],
      ['x++ (post)', `${a++} → ${a}`], ['++y (pre)', b + 1],
    ]);
  },
  'card-assignment': () => {
    let a = 10;
    const steps = [
      ['a = 10', () => a], ['a += 5', () => (a += 5)], ['a -= 3', () => (a -= 3)],
      ['a *= 2', () => (a *= 2)], ['a /= 4', () => (a /= 4)], ['a %= 5', () => (a %= 5)],
    ];
    return show(steps.map(([label, step]) => [label, step()]));
  },
  'card-comparison': () => {
    const x = 10;
    return show([
        ['x == "10"', x == '10'], ['x === "10"', x === '10'],
        ['x != 5', x != 5], ['x !== 10', x !== 10], ['x > 5', x > 5], ['x <= 10', x <= 10],
    ]);
  },
  'card-logical': () => {
    const x = 10, y = 5;
    return show([['x > 5 && y < 10', x > 5 && y < 10], ['x > 5 || y > 10', x > 5 || y > 10], ['!(x > 5)', !(x > 5)]]);
  },
  'card-ternary': () => {
    const age = 18;
    return show([['msg', age >= 18 ? 'You are an adult' : 'You are a minor']]);
  },
  'card-typeof': () =>
    show([
      ['typeof 42', typeof 42], ["typeof 'hi'", typeof 'hi'], ['typeof null', typeof null],
      ['[1,2,3] instanceof Array', [1, 2, 3] instanceof Array],
    ]),
  'card-nullish': () => {
    const user = null;
    const count = 0;
    return show([["user ?? 'Guest'", user ?? 'Guest'], ['count ?? 10', count ?? 10]]);
  },
  'card-ifelse': (card) => {
    const raw = card.querySelector('#score')?.value.trim();
    if (!raw) return 'Please enter a score.';
    const score = Number(raw);
    const grade = score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : 'D';
    return show([[`grade(${score})`, grade]]);
  },
  'card-switch': (card) => {
    const raw = card.querySelector('#day')?.value.trim();
    if (!raw) return 'Please enter a number from 1 to 7.';
    const n = Number(raw);
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    return show([[`dayName(${n})`, days[n - 1] ?? 'Invalid']]);
  },
  'card-optional': () => {
    const user = { profile: { name: 'Ava' } };
    return show([['user?.profile?.name', user?.profile?.name], ['user?.address?.street', user?.address?.street]]);
  },
};

export function attachOperatorDemos(root) {
  const onClick = (e) => {
    const button = e.target.closest?.('.btn-row button');
    const card = button?.closest('.card');
    const out = card?.querySelector('.out');
    if (!out || !demos[card.id]) return;
    out.textContent = button.classList.contains('secondary') ? '' : demos[card.id](card);
  };
  root.addEventListener('click', onClick);
  return () => root.removeEventListener('click', onClick);
}
