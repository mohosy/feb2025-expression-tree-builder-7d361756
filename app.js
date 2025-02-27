var exprInput = document.getElementById('expr');
var buildBtn = document.getElementById('build');
var sampleBtn = document.getElementById('sample');
var clearBtn = document.getElementById('clear');
var valueEl = document.getElementById('value');
var treeEl = document.getElementById('tree');
var errorEl = document.getElementById('error');

buildBtn.onclick = run;
sampleBtn.onclick = function () {
  exprInput.value = '8*(2+3)-4/(1+1)';
  run();
};
clearBtn.onclick = function () {
  exprInput.value = '';
  valueEl.textContent = 'Value: --';
  treeEl.textContent = '';
  errorEl.textContent = '';
};

run();

function run() {
  var source = exprInput.value.trim();
  if (!source) {
    errorEl.textContent = 'Expression is empty.';
    treeEl.textContent = '';
    valueEl.textContent = 'Value: --';
    return;
  }

  try {
    var tokens = tokenize(source);
    var postfix = toPostfix(tokens);
    var tree = treeFromPostfix(postfix);
    var value = evalTree(tree);

    valueEl.textContent = 'Value: ' + value;
    treeEl.textContent = printTree(tree);
    errorEl.textContent = '';
  } catch (err) {
    errorEl.textContent = err.message;
    treeEl.textContent = '';
    valueEl.textContent = 'Value: --';
  }
}

function tokenize(input) {
  var out = [];
  var i = 0;

  while (i < input.length) {
    var ch = input[i];

    if (ch === ' ') {
      i++;
      continue;
    }

    if ('()+-*/'.indexOf(ch) >= 0) {
      out.push(ch);
      i++;
      continue;
    }

    if (isDigit(ch)) {
      var num = ch;
      i++;
      while (i < input.length && (isDigit(input[i]) || input[i] === '.')) {
        num += input[i];
        i++;
      }
      out.push(num);
      continue;
    }

    throw new Error('Invalid character: ' + ch);
  }

  return out;
}

function toPostfix(tokens) {
  var output = [];
  var ops = [];

  for (var i = 0; i < tokens.length; i++) {
    var t = tokens[i];

    if (isNumberToken(t)) {
      output.push(t);
    } else if (isOp(t)) {
      while (ops.length && isOp(ops[ops.length - 1]) && precedence(ops[ops.length - 1]) >= precedence(t)) {
        output.push(ops.pop());
      }
      ops.push(t);
    } else if (t === '(') {
      ops.push(t);
    } else if (t === ')') {
      while (ops.length && ops[ops.length - 1] !== '(') {
        output.push(ops.pop());
      }
      if (!ops.length) throw new Error('Mismatched parentheses.');
      ops.pop();
    }
  }

  while (ops.length) {
    var top = ops.pop();
    if (top === '(') throw new Error('Mismatched parentheses.');
    output.push(top);
  }

  return output;
}

function treeFromPostfix(postfix) {
  var stack = [];

  for (var i = 0; i < postfix.length; i++) {
    var t = postfix[i];

    if (isNumberToken(t)) {
      stack.push({ type: 'num', value: parseFloat(t) });
      continue;
    }

    if (isOp(t)) {
      if (stack.length < 2) throw new Error('Invalid expression near operator ' + t);
      var right = stack.pop();
      var left = stack.pop();
      stack.push({ type: 'op', op: t, left: left, right: right });
      continue;
    }
  }

  if (stack.length !== 1) throw new Error('Invalid expression.');
  return stack[0];
}

function evalTree(node) {
  if (node.type === 'num') return node.value;

  var a = evalTree(node.left);
  var b = evalTree(node.right);

  if (node.op === '+') return a + b;
  if (node.op === '-') return a - b;
  if (node.op === '*') return a * b;
  if (node.op === '/') {
    if (b === 0) throw new Error('Division by zero.');
    return a / b;
  }

  throw new Error('Unknown operator: ' + node.op);
}

function printTree(node, prefix, isLast) {
  prefix = prefix || '';
  isLast = typeof isLast === 'boolean' ? isLast : true;

  var label = node.type === 'num' ? String(node.value) : node.op;
  var line = prefix + (prefix ? (isLast ? '└─ ' : '├─ ') : '') + label + '\n';

  if (node.type === 'num') return line;

  var nextPrefix = prefix + (prefix ? (isLast ? '   ' : '│  ') : '');
  line += printTree(node.left, nextPrefix, false);
  line += printTree(node.right, nextPrefix, true);
  return line;
}

function isDigit(ch) {
  return ch >= '0' && ch <= '9';
}

function isOp(ch) {
  return ch === '+' || ch === '-' || ch === '*' || ch === '/';
}

function precedence(op) {
  if (op === '+' || op === '-') return 1;
  if (op === '*' || op === '/') return 2;
  return 0;
}

function isNumberToken(t) {
  return !isNaN(parseFloat(t));
}
