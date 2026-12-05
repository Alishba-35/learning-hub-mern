// "Operators & Conditions" lesson ke cards ka chalne wala code (card id -> code)
export const OPERATOR_DEMOS = {
  'card-arithmetic': "let x = 10, y = 5;\nconsole.log(x + y, x - y, x * y);\nconsole.log(x / y, x % y, x ** 2);\n\nlet a = 10;\nconsole.log(a++, a); // post: pehle value, phir +1\nlet b = 5;\nconsole.log(++b);    // pre: pehle +1",
  'card-assignment': "let a = 10;\na += 5; console.log(a);\na -= 3; console.log(a);\na *= 2; console.log(a);\na /= 4; console.log(a);\na %= 5; console.log(a);",
  'card-comparison': "let x = 10;\nconsole.log(x == \"10\");  // coercion\nconsole.log(x === \"10\"); // strict\nconsole.log(x != 5, x !== 10);\nconsole.log(x > 5, x <= 10);",
  'card-logical': "let x = 10, y = 5;\nconsole.log(x > 5 && y < 10);\nconsole.log(x > 5 || y > 10);\nconsole.log(!(x > 5));",
  'card-ternary': "const age = 18;\nconst msg = age >= 18 ? 'You are an adult' : 'You are a minor';\nconsole.log(msg);",
  'card-typeof': "console.log(typeof 42);\nconsole.log(typeof 'hi');\nconsole.log(typeof null); // quirk\nconsole.log([1, 2, 3] instanceof Array);",
  'card-nullish': "let user = null;\nconsole.log(user ?? 'Guest');\n\nlet count = 0;\nconsole.log(count ?? 10); // 0",
  'card-ifelse': "function grade(score) {\n  if (score >= 90) return 'A';\n  else if (score >= 75) return 'B';\n  else if (score >= 60) return 'C';\n  else return 'D';\n}\n\nconsole.log(grade(85)); // score badal kar dekhein",
  'card-switch': "function dayName(n) {\n  switch (n) {\n    case 1: return 'Monday';\n    case 2: return 'Tuesday';\n    case 3: return 'Wednesday';\n    case 4: return 'Thursday';\n    case 5: return 'Friday';\n    case 6: return 'Saturday';\n    case 7: return 'Sunday';\n    default: return 'Invalid';\n  }\n}\n\nconsole.log(dayName(3));",
  'card-optional': "const user = { profile: { name: 'Ava' } };\nconsole.log(user?.profile?.name);\nconsole.log(user?.address?.street);",
};
