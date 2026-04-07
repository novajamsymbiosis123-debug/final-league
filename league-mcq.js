'use strict';

/**
 * league-mcq.js — Code Combat League MCQ Question Bank
 * Covers: C, C++, Python, JavaScript
 * 60 questions total (15 per language)
 */

const MCQ_BANK = [
  // ── C ──────────────────────────────────────────────────────
  {
    id: 'c1', lang: 'C', difficulty: 'easy',
    q: 'What is the output of: printf("%d", sizeof(int));',
    opts: ['2', '4', '8', 'Depends on platform'],
    answer: 3,
    exp: 'sizeof(int) is platform-dependent (typically 4 on 32/64-bit systems, but not guaranteed).'
  },
  {
    id: 'c2', lang: 'C', difficulty: 'easy',
    q: 'Which header file is needed for malloc()?',
    opts: ['<memory.h>', '<stdlib.h>', '<alloc.h>', '<malloc.h>'],
    answer: 1,
    exp: 'malloc() is declared in <stdlib.h>.'
  },
  {
    id: 'c3', lang: 'C', difficulty: 'easy',
    q: 'What does the "const" keyword do when applied to a pointer: int * const p?',
    opts: [
      'The value pointed to cannot change',
      'The pointer itself cannot be reassigned',
      'Both the pointer and value are constant',
      'Neither is constant'
    ],
    answer: 1,
    exp: 'int * const p — the pointer p itself is constant; the int value it points to can still change.'
  },
  {
    id: 'c4', lang: 'C', difficulty: 'medium',
    q: 'What is the output?\nint a = 5;\nprintf("%d %d", a++, ++a);',
    opts: ['5 7', '6 7', '5 6', 'Undefined behavior'],
    answer: 3,
    exp: 'Modifying a variable twice between sequence points is undefined behavior in C.'
  },
  {
    id: 'c5', lang: 'C', difficulty: 'medium',
    q: 'Which of the following is NOT a valid storage class in C?',
    opts: ['auto', 'register', 'static', 'dynamic'],
    answer: 3,
    exp: 'C has four storage classes: auto, register, static, extern. "dynamic" is not one.'
  },
  {
    id: 'c6', lang: 'C', difficulty: 'medium',
    q: 'What is a dangling pointer?',
    opts: [
      'A pointer that points to NULL',
      'A pointer that points to freed/invalid memory',
      'A pointer to a pointer',
      'An uninitialized pointer'
    ],
    answer: 1,
    exp: 'A dangling pointer points to memory that has been deallocated or gone out of scope.'
  },
  {
    id: 'c7', lang: 'C', difficulty: 'medium',
    q: 'What does "volatile" keyword mean in C?',
    opts: [
      'Variable cannot be changed',
      'Variable may be changed by external hardware/OS/thread',
      'Variable is stored in register',
      'Variable is thread-safe'
    ],
    answer: 1,
    exp: 'volatile tells the compiler not to optimize reads/writes as the value may change outside program control.'
  },
  {
    id: 'c8', lang: 'C', difficulty: 'hard',
    q: 'What does this output?\nchar s[] = "hello";\nprintf("%d", strlen(s));',
    opts: ['6', '5', '4', 'Error'],
    answer: 1,
    exp: 'strlen counts characters excluding the null terminator, so "hello" has length 5.'
  },
  {
    id: 'c9', lang: 'C', difficulty: 'hard',
    q: 'In C, what is the difference between malloc() and calloc()?',
    opts: [
      'malloc is faster; calloc initializes memory to zero',
      'calloc allocates contiguous memory; malloc does not',
      'There is no difference',
      'malloc takes size in bytes; calloc takes element count'
    ],
    answer: 0,
    exp: 'calloc initializes allocated memory to zero and takes (count, size) params; malloc leaves memory uninitialized.'
  },
  {
    id: 'c10', lang: 'C', difficulty: 'hard',
    q: 'What is the output?\nint arr[] = {1,2,3,4,5};\nprintf("%d", *(arr+2));',
    opts: ['1', '3', '2', 'Error'],
    answer: 1,
    exp: 'arr+2 points to the 3rd element (index 2), which is 3.'
  },
  {
    id: 'c11', lang: 'C', difficulty: 'easy',
    q: 'Which loop guarantees execution at least once?',
    opts: ['for', 'while', 'do-while', 'None of the above'],
    answer: 2,
    exp: 'do-while checks the condition after execution, guaranteeing the body runs at least once.'
  },
  {
    id: 'c12', lang: 'C', difficulty: 'medium',
    q: 'What is the size of a structure: struct { char c; int i; }?',
    opts: ['5 bytes', '8 bytes', '4 bytes', 'Depends on padding'],
    answer: 3,
    exp: 'Structure size depends on compiler padding/alignment rules.'
  },
  {
    id: 'c13', lang: 'C', difficulty: 'easy',
    q: 'Which function is used to close a file in C?',
    opts: ['close()', 'fclose()', 'end()', 'fend()'],
    answer: 1,
    exp: 'fclose(FILE *stream) closes the file and flushes the buffer.'
  },
  {
    id: 'c14', lang: 'C', difficulty: 'medium',
    q: 'What is the correct way to declare a pointer to a function returning int?',
    opts: ['int *func()', 'int (*func)()', 'int &func()', '*int func()'],
    answer: 1,
    exp: 'int (*func)() declares a pointer to a function that returns int.'
  },
  {
    id: 'c15', lang: 'C', difficulty: 'hard',
    q: 'What does "static" mean inside a function in C?',
    opts: [
      'Variable is global',
      'Variable retains its value between function calls',
      'Variable is stored on heap',
      'Variable cannot be modified'
    ],
    answer: 1,
    exp: 'A static local variable retains its value across function invocations.'
  },

  // ── C++ ────────────────────────────────────────────────────
  {
    id: 'cpp1', lang: 'C++', difficulty: 'easy',
    q: 'What is the output?\ncout << (10 / 3);',
    opts: ['3.33', '3', '4', '3.0'],
    answer: 1,
    exp: 'Integer division in C++ truncates toward zero: 10/3 = 3.'
  },
  {
    id: 'cpp2', lang: 'C++', difficulty: 'easy',
    q: 'Which keyword is used to prevent a class from being inherited?',
    opts: ['sealed', 'final', 'static', 'const'],
    answer: 1,
    exp: 'The "final" specifier (C++11) prevents a class from being used as a base class.'
  },
  {
    id: 'cpp3', lang: 'C++', difficulty: 'easy',
    q: 'What is the difference between new and malloc()?',
    opts: [
      'No difference',
      'new calls constructors; malloc does not',
      'malloc is type-safe; new is not',
      'new is C-style; malloc is C++'
    ],
    answer: 1,
    exp: 'new allocates memory AND calls the constructor. malloc only allocates raw memory.'
  },
  {
    id: 'cpp4', lang: 'C++', difficulty: 'medium',
    q: 'What is a virtual destructor used for?',
    opts: [
      'To prevent object destruction',
      'To ensure derived class destructors are called via base pointer',
      'To speed up destruction',
      'To destroy static objects'
    ],
    answer: 1,
    exp: 'A virtual destructor ensures that when delete is called on a base class pointer, the derived destructor runs.'
  },
  {
    id: 'cpp5', lang: 'C++', difficulty: 'medium',
    q: 'What does the "explicit" keyword prevent?',
    opts: [
      'Function overriding',
      'Implicit conversions via single-argument constructors',
      'Multiple inheritance',
      'Template instantiation'
    ],
    answer: 1,
    exp: 'explicit prevents the compiler from using that constructor for implicit type conversions.'
  },
  {
    id: 'cpp6', lang: 'C++', difficulty: 'medium',
    q: 'What is a pure virtual function?',
    opts: [
      'A function with no return type',
      'A virtual function declared with = 0 making the class abstract',
      'A function that cannot be overridden',
      'A static virtual function'
    ],
    answer: 1,
    exp: 'virtual void f() = 0 makes f pure virtual; the class becomes abstract and cannot be instantiated.'
  },
  {
    id: 'cpp7', lang: 'C++', difficulty: 'hard',
    q: 'What is RAII in C++?',
    opts: [
      'Random Access Iterator Interface',
      'Resource Acquisition Is Initialization — tying resource lifetime to object lifetime',
      'Runtime Abstraction and Inheritance Interface',
      'A memory allocation strategy'
    ],
    answer: 1,
    exp: 'RAII binds resource lifecycle to object scope; destructors release resources automatically.'
  },
  {
    id: 'cpp8', lang: 'C++', difficulty: 'hard',
    q: 'What is the Rule of Five in modern C++?',
    opts: [
      'A class should have at most 5 methods',
      'If you define any of destructor/copy ctor/copy assign/move ctor/move assign, define all five',
      'A template can have at most 5 parameters',
      'Inherit from at most 5 base classes'
    ],
    answer: 1,
    exp: 'If resource management is needed, all five special member functions should be explicitly defined.'
  },
  {
    id: 'cpp9', lang: 'C++', difficulty: 'medium',
    q: 'Which container provides O(1) average lookup by key?',
    opts: ['std::map', 'std::set', 'std::unordered_map', 'std::vector'],
    answer: 2,
    exp: 'std::unordered_map uses hashing for O(1) average-case lookup.'
  },
  {
    id: 'cpp10', lang: 'C++', difficulty: 'easy',
    q: 'What does "override" keyword do in C++11?',
    opts: [
      'Prevents the function from being overridden further',
      'Explicitly marks a function as overriding a virtual base function',
      'Makes a function inline',
      'Marks a function as deprecated'
    ],
    answer: 1,
    exp: 'override enables compile-time checking that the function actually overrides a base virtual function.'
  },
  {
    id: 'cpp11', lang: 'C++', difficulty: 'hard',
    q: 'What is the output?\nint x = 0;\nauto f = [&x]() { return ++x; };\ncout << f() << " " << f();',
    opts: ['0 1', '1 2', '2 1', 'Undefined'],
    answer: 1,
    exp: 'Lambda captures x by reference; two calls increment x to 1 then 2, printing "1 2".'
  },
  {
    id: 'cpp12', lang: 'C++', difficulty: 'medium',
    q: 'What is move semantics used for?',
    opts: [
      'Moving code between files',
      'Transferring ownership of resources without copying, improving performance',
      'Moving objects between threads',
      'Changing variable scope'
    ],
    answer: 1,
    exp: 'Move semantics (C++11) allow transferring resource ownership cheaply, avoiding unnecessary deep copies.'
  },
  {
    id: 'cpp13', lang: 'C++', difficulty: 'easy',
    q: 'What is a template in C++?',
    opts: [
      'A design pattern',
      'A mechanism for generic programming — write code once for multiple types',
      'A type of inheritance',
      'A preprocessor macro'
    ],
    answer: 1,
    exp: 'Templates allow functions and classes to work with any type specified at compile time.'
  },
  {
    id: 'cpp14', lang: 'C++', difficulty: 'medium',
    q: 'What does std::unique_ptr provide over a raw pointer?',
    opts: [
      'Faster access',
      'Automatic memory deallocation when out of scope (ownership semantics)',
      'Shared ownership',
      'Thread safety'
    ],
    answer: 1,
    exp: 'unique_ptr implements RAII for heap-allocated objects — memory is freed when the smart pointer is destroyed.'
  },
  {
    id: 'cpp15', lang: 'C++', difficulty: 'hard',
    q: 'What is the diamond problem in C++?',
    opts: [
      'A performance issue in nested loops',
      'Ambiguity from inheriting two copies of a grandparent class in multiple inheritance',
      'A deadlock pattern',
      'An infinite recursion issue'
    ],
    answer: 1,
    exp: 'When two classes B,C both inherit A, and D inherits B and C, D gets two copies of A. Solved by virtual inheritance.'
  },

  // ── Python ─────────────────────────────────────────────────
  {
    id: 'py1', lang: 'Python', difficulty: 'easy',
    q: 'What is the output of: print(type([]))?',
    opts: ["<class 'array'>", "<class 'list'>", "<class 'tuple'>", "<class 'dict'>"],
    answer: 1,
    exp: '[] creates a list; type([]) returns <class "list">.'
  },
  {
    id: 'py2', lang: 'Python', difficulty: 'easy',
    q: 'What does "is" operator check in Python?',
    opts: [
      'Value equality',
      'Identity (same object in memory)',
      'Type equality',
      'String matching'
    ],
    answer: 1,
    exp: '"is" checks object identity (same memory address), while "==" checks value equality.'
  },
  {
    id: 'py3', lang: 'Python', difficulty: 'easy',
    q: 'Which of these is immutable in Python?',
    opts: ['list', 'dict', 'tuple', 'set'],
    answer: 2,
    exp: 'Tuples are immutable — their elements cannot be changed after creation.'
  },
  {
    id: 'py4', lang: 'Python', difficulty: 'medium',
    q: 'What is the output?\nx = [1,2,3]\ny = x\ny.append(4)\nprint(x)',
    opts: ['[1,2,3]', '[1,2,3,4]', 'Error', '[4]'],
    answer: 1,
    exp: 'y = x assigns the same reference; modifying y also modifies x.'
  },
  {
    id: 'py5', lang: 'Python', difficulty: 'medium',
    q: 'What does the @property decorator do?',
    opts: [
      'Makes a method static',
      'Allows a method to be accessed like an attribute',
      'Makes a class abstract',
      'Caches the return value'
    ],
    answer: 1,
    exp: '@property allows a method to be called without parentheses, like an attribute getter.'
  },
  {
    id: 'py6', lang: 'Python', difficulty: 'medium',
    q: 'What is a generator in Python?',
    opts: [
      'A function that returns a list',
      'An object that yields values lazily using "yield"',
      'A class that generates random numbers',
      'A built-in sorting function'
    ],
    answer: 1,
    exp: 'Generators use yield to produce values one at a time, enabling lazy evaluation and memory efficiency.'
  },
  {
    id: 'py7', lang: 'Python', difficulty: 'hard',
    q: 'What is the output?\nprint(0.1 + 0.2 == 0.3)',
    opts: ['True', 'False', 'Error', 'None'],
    answer: 1,
    exp: 'Due to floating-point representation, 0.1+0.2 ≈ 0.30000000000000004, not exactly 0.3.'
  },
  {
    id: 'py8', lang: 'Python', difficulty: 'hard',
    q: 'What is the GIL in Python?',
    opts: [
      'Global Index Library',
      'Global Interpreter Lock — prevents multiple threads from executing Python bytecode simultaneously',
      'A garbage collection mechanism',
      'A module for parallel computing'
    ],
    answer: 1,
    exp: 'The GIL ensures only one thread runs Python bytecode at a time, simplifying memory management.'
  },
  {
    id: 'py9', lang: 'Python', difficulty: 'medium',
    q: 'What does *args mean in a function signature?',
    opts: [
      'Pointer to arguments',
      'Accepts any number of positional arguments as a tuple',
      'Keyword-only arguments',
      'Required arguments'
    ],
    answer: 1,
    exp: '*args collects extra positional arguments into a tuple.'
  },
  {
    id: 'py10', lang: 'Python', difficulty: 'easy',
    q: 'How do you create a shallow copy of a list in Python?',
    opts: ['list.deepcopy()', 'list[:]', 'list.clone()', 'copy(list)'],
    answer: 1,
    exp: 'list[:] creates a shallow copy of a list using slice notation.'
  },
  {
    id: 'py11', lang: 'Python', difficulty: 'hard',
    q: 'What is a decorator in Python?',
    opts: [
      'A CSS-like styling annotation',
      'A function that wraps another function to extend its behavior',
      'A class method modifier',
      'A type hint annotation'
    ],
    answer: 1,
    exp: 'A decorator is a higher-order function that takes a function and returns an enhanced version of it.'
  },
  {
    id: 'py12', lang: 'Python', difficulty: 'medium',
    q: 'What is the difference between __str__ and __repr__?',
    opts: [
      'No difference',
      '__str__ is for end users; __repr__ is for developers (unambiguous representation)',
      '__repr__ is called by print(); __str__ is not',
      '__str__ is for strings only'
    ],
    answer: 1,
    exp: '__repr__ is unambiguous (used in REPL), __str__ is human-friendly (used by print).'
  },
  {
    id: 'py13', lang: 'Python', difficulty: 'easy',
    q: 'What is a list comprehension?',
    opts: [
      'A way to compress list size',
      'A concise syntax to create lists: [expr for item in iterable if cond]',
      'A method to understand list contents',
      'A sorted list'
    ],
    answer: 1,
    exp: 'List comprehensions provide a compact way to create lists from iterables.'
  },
  {
    id: 'py14', lang: 'Python', difficulty: 'hard',
    q: 'What is the output?\nd = {"a": 1}\nd.setdefault("a", 99)\nprint(d["a"])',
    opts: ['99', '1', 'Error', 'None'],
    answer: 1,
    exp: 'setdefault only sets the key if it does NOT exist; since "a" exists with value 1, it stays 1.'
  },
  {
    id: 'py15', lang: 'Python', difficulty: 'medium',
    q: 'What does the "with" statement do?',
    opts: [
      'Creates a new scope',
      'Manages context — ensures proper resource acquisition and release via __enter__/__exit__',
      'Imports a module',
      'Defines a named block'
    ],
    answer: 1,
    exp: 'The "with" statement uses context managers to ensure cleanup (like closing files) even if exceptions occur.'
  },

  // ── JavaScript ─────────────────────────────────────────────
  {
    id: 'js1', lang: 'JavaScript', difficulty: 'easy',
    q: 'What is the output?\nconsole.log(typeof null)',
    opts: ['"null"', '"undefined"', '"object"', '"boolean"'],
    answer: 2,
    exp: 'typeof null returns "object" — a historical bug in JavaScript that was never fixed.'
  },
  {
    id: 'js2', lang: 'JavaScript', difficulty: 'easy',
    q: 'What is the difference between == and ===?',
    opts: [
      'No difference',
      '=== checks value and type (strict); == performs type coercion',
      '== is faster',
      '=== is only for numbers'
    ],
    answer: 1,
    exp: 'Triple equals (===) does not perform type coercion, making it safer and more predictable.'
  },
  {
    id: 'js3', lang: 'JavaScript', difficulty: 'easy',
    q: 'What does "use strict" do?',
    opts: [
      'Enables TypeScript mode',
      'Enforces stricter parsing — prevents silent errors, forbids undeclared variables',
      'Makes code run faster',
      'Enables ES6 features'
    ],
    answer: 1,
    exp: '"use strict" catches common mistakes and prevents use of unsafe features.'
  },
  {
    id: 'js4', lang: 'JavaScript', difficulty: 'medium',
    q: 'What is event bubbling?',
    opts: [
      'Events propagate from child to parent elements',
      'Events fire multiple times',
      'Events propagate from parent to child',
      'Async event handling'
    ],
    answer: 0,
    exp: 'Event bubbling means an event fires on the target then propagates up through ancestor elements.'
  },
  {
    id: 'js5', lang: 'JavaScript', difficulty: 'medium',
    q: 'What is a closure in JavaScript?',
    opts: [
      'A way to close a browser window',
      'A function that retains access to its lexical scope even when executed outside that scope',
      'A private class method',
      'An immediately invoked function'
    ],
    answer: 1,
    exp: 'Closures allow inner functions to access outer function variables even after the outer function returns.'
  },
  {
    id: 'js6', lang: 'JavaScript', difficulty: 'medium',
    q: 'What is the output?\nconsole.log(1 + "2" + 3)',
    opts: ['"123"', '6', '"15"', 'Error'],
    answer: 0,
    exp: '1 + "2" = "12" (number coerced to string), then "12" + 3 = "123".'
  },
  {
    id: 'js7', lang: 'JavaScript', difficulty: 'hard',
    q: 'What is the event loop in JavaScript?',
    opts: [
      'A for loop for DOM events',
      'A mechanism that enables non-blocking I/O by processing the call stack, microtask queue, and task queue',
      'A listener for all browser events',
      'A JavaScript engine feature'
    ],
    answer: 1,
    exp: 'The event loop allows JS to handle async operations by moving callbacks from queues to the call stack when it\'s empty.'
  },
  {
    id: 'js8', lang: 'JavaScript', difficulty: 'hard',
    q: 'What is the output?\nconsole.log([] + []);\nconsole.log([] + {});\nconsole.log({} + []);',
    opts: [
      '"" / "[object Object]" / "[object Object]"',
      '"" / "[object Object]" / 0',
      '"" / "[object Object]" / "[object Object]"',
      'Error / Error / Error'
    ],
    answer: 0,
    exp: 'JS type coercion: []+[] = "", []+{} = "[object Object]", {}+[] is 0 at statement level but "[object Object]" in expression context.'
  },
  {
    id: 'js9', lang: 'JavaScript', difficulty: 'medium',
    q: 'What does Promise.all() do?',
    opts: [
      'Runs promises sequentially',
      'Runs promises in parallel and resolves when ALL resolve (or rejects on first rejection)',
      'Returns the first resolved promise',
      'Catches all errors'
    ],
    answer: 1,
    exp: 'Promise.all() takes an array of promises and resolves with an array of all results, or rejects on first failure.'
  },
  {
    id: 'js10', lang: 'JavaScript', difficulty: 'easy',
    q: 'What is "hoisting" in JavaScript?',
    opts: [
      'Moving DOM elements up the tree',
      'Variable/function declarations are moved to the top of their scope before execution',
      'Lifting event listeners',
      'Async function behavior'
    ],
    answer: 1,
    exp: 'Hoisting moves declarations (not initializations) to the top of their scope during compilation.'
  },
  {
    id: 'js11', lang: 'JavaScript', difficulty: 'hard',
    q: 'What is the difference between let, const, and var?',
    opts: [
      'No practical difference',
      'var is function-scoped and hoisted; let/const are block-scoped; const cannot be reassigned',
      'const is the fastest',
      'let is deprecated'
    ],
    answer: 1,
    exp: 'var has function scope and is hoisted; let/const are block-scoped (ES6+); const bindings cannot be reassigned.'
  },
  {
    id: 'js12', lang: 'JavaScript', difficulty: 'medium',
    q: 'What is the "this" keyword in an arrow function?',
    opts: [
      'Refers to the arrow function itself',
      'Inherits "this" from the enclosing lexical scope (no own "this")',
      'Refers to the global object',
      'Is always undefined'
    ],
    answer: 1,
    exp: 'Arrow functions do not have their own "this"; they inherit it from the surrounding scope.'
  },
  {
    id: 'js13', lang: 'JavaScript', difficulty: 'easy',
    q: 'What does Array.prototype.map() return?',
    opts: [
      'The original array modified',
      'A new array with each element transformed by the callback',
      'undefined',
      'A boolean'
    ],
    answer: 1,
    exp: 'map() creates a NEW array with the results of calling the callback on every element.'
  },
  {
    id: 'js14', lang: 'JavaScript', difficulty: 'medium',
    q: 'What is the prototype chain used for?',
    opts: [
      'Chaining array methods',
      'Inheritance — objects inherit properties/methods from their prototype',
      'Linking promises',
      'Performance optimization'
    ],
    answer: 1,
    exp: 'JavaScript uses prototype chains for inheritance — if a property is not found, JS walks up the chain.'
  },
  {
    id: 'js15', lang: 'JavaScript', difficulty: 'hard',
    q: 'What is the output?\nasync function f() { return 1; }\nf().then(v => console.log(v));',
    opts: ['undefined', '1', 'Promise {1}', 'Error'],
    answer: 1,
    exp: 'async functions return a Promise; the resolved value (1) is passed to .then().'
  },
];

/**
 * Generate a randomized MCQ test of given length
 * Ensures balanced language coverage
 */
function generateTest(questionCount = 40) {
  const byLang = {};
  for (const q of MCQ_BANK) {
    if (!byLang[q.lang]) byLang[q.lang] = [];
    byLang[q.lang].push(q);
  }

  const langs = Object.keys(byLang);
  const perLang = Math.floor(questionCount / langs.length);
  const remainder = questionCount % langs.length;

  let selected = [];
  langs.forEach((lang, i) => {
    const count = perLang + (i < remainder ? 1 : 0);
    const shuffled = [...byLang[lang]].sort(() => Math.random() - 0.5);
    selected.push(...shuffled.slice(0, count));
  });

  return selected.sort(() => Math.random() - 0.5).map((q, idx) => ({
    ...q,
    num: idx + 1,
  }));
}

/**
 * Score an MCQ submission
 */
function scoreSubmission(questions, answers) {
  let correct = 0;
  const details = [];
  for (const q of questions) {
    const given = answers[q.id];
    const isCorrect = given === q.answer;
    if (isCorrect) correct++;
    details.push({
      id: q.id,
      lang: q.lang,
      correct: isCorrect,
      given,
      answer: q.answer,
      exp: q.exp,
    });
  }
  return {
    score: correct,
    total: questions.length,
    percentage: Math.round((correct / questions.length) * 100),
    details,
    byLang: summarizeByLang(details),
  };
}

function summarizeByLang(details) {
  const m = {};
  for (const d of details) {
    if (!m[d.lang]) m[d.lang] = { correct: 0, total: 0 };
    m[d.lang].total++;
    if (d.correct) m[d.lang].correct++;
  }
  return m;
}

module.exports = { MCQ_BANK, generateTest, scoreSubmission };
