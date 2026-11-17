import type { LocalizedText, Task } from '@/domain/types';

/**
 * Task bank. In production this would come from a CMS or the database;
 * the shape (Task) stays the same, so the UI does not change.
 */

const L = (en: string, de: string): LocalizedText => ({ en, de });
const r = String.raw;

export const TASKS: Task[] = [
  /* ---------------------------- Fractions ---------------------------- */
  {
    id: 'frac-1',
    skill: 'fractions',
    difficulty: 1,
    prompt: L(r`Calculate $\dfrac{1}{4} + \dfrac{2}{4}$`, r`Berechne $\dfrac{1}{4} + \dfrac{2}{4}$`),
    answer: { kind: 'fraction', num: 3, den: 4 },
    hints: [
      L('Both fractions already have the same denominator. What does that make easy?', 'Beide Brüche haben schon denselben Nenner. Was wird dadurch einfach?'),
      L('With equal denominators you only add the numerators.', 'Bei gleichen Nennern addierst du nur die Zähler.'),
      L(r`$1 + 2 = 3$, and the denominator stays $4$.`, r`$1 + 2 = 3$, und der Nenner bleibt $4$.`),
    ],
    steps: [
      L('Look at the pieces: both are quarters of the same bar.', 'Schau auf die Stücke: Beides sind Viertel desselben Balkens.'),
      L(r`Count the quarters: $1 + 2 = 3$ quarters.`, r`Zähle die Viertel: $1 + 2 = 3$ Viertel.`),
      L(r`So the result is $\dfrac{3}{4}$. The denominator does not change.`, r`Das Ergebnis ist $\dfrac{3}{4}$. Der Nenner ändert sich nicht.`),
    ],
    misconceptions: [
      {
        id: 'add-denominators',
        kind: 'concept',
        answers: ['3/8'],
        feedback: L(
          'It looks like you added the denominators too. The denominator tells the size of the pieces, and quarters stay quarters.',
          'Es sieht so aus, als hättest du auch die Nenner addiert. Der Nenner sagt, wie groß die Stücke sind, und Viertel bleiben Viertel.',
        ),
      },
    ],
    visual: { type: 'fraction-bars', fractions: [[1, 4], [2, 4]] },
  },
  {
    id: 'frac-2',
    skill: 'fractions',
    difficulty: 1,
    prompt: L(r`Calculate $\dfrac{1}{3} + \dfrac{1}{6}$`, r`Berechne $\dfrac{1}{3} + \dfrac{1}{6}$`),
    answer: { kind: 'fraction', num: 1, den: 2 },
    hints: [
      L('The denominators are different. Can you write one third with sixths?', 'Die Nenner sind verschieden. Kannst du ein Drittel in Sechsteln schreiben?'),
      L(r`$\dfrac{1}{3} = \dfrac{2}{6}$`, r`$\dfrac{1}{3} = \dfrac{2}{6}$`),
      L(r`$\dfrac{2}{6} + \dfrac{1}{6} = \dfrac{3}{6}$. Can you simplify it?`, r`$\dfrac{2}{6} + \dfrac{1}{6} = \dfrac{3}{6}$. Kannst du kürzen?`),
    ],
    steps: [
      L('Find a common denominator: 6 works for both 3 and 6.', 'Finde einen gemeinsamen Nenner: 6 passt zu 3 und 6.'),
      L(r`Expand: $\dfrac{1}{3} = \dfrac{2}{6}$`, r`Erweitern: $\dfrac{1}{3} = \dfrac{2}{6}$`),
      L(r`Add: $\dfrac{2}{6} + \dfrac{1}{6} = \dfrac{3}{6} = \dfrac{1}{2}$`, r`Addieren: $\dfrac{2}{6} + \dfrac{1}{6} = \dfrac{3}{6} = \dfrac{1}{2}$`),
    ],
    misconceptions: [
      {
        id: 'add-denominators',
        kind: 'concept',
        answers: ['2/9'],
        feedback: L(
          'You added numerators and denominators separately. First make the pieces the same size (common denominator).',
          'Du hast Zähler und Nenner getrennt addiert. Mach zuerst die Stücke gleich groß (gemeinsamer Nenner).',
        ),
      },
    ],
    visual: { type: 'fraction-bars', fractions: [[1, 3], [1, 6]] },
  },
  {
    id: 'frac-3',
    skill: 'fractions',
    difficulty: 2,
    prompt: L(r`Calculate $\dfrac{2}{3} + \dfrac{1}{4}$`, r`Berechne $\dfrac{2}{3} + \dfrac{1}{4}$`),
    answer: { kind: 'fraction', num: 11, den: 12 },
    hints: [
      L('Which number can be divided by both 3 and 4?', 'Welche Zahl ist durch 3 und durch 4 teilbar?'),
      L(r`Use $12$: $\dfrac{2}{3} = \dfrac{8}{12}$ and $\dfrac{1}{4} = \dfrac{3}{12}$`, r`Nimm $12$: $\dfrac{2}{3} = \dfrac{8}{12}$ und $\dfrac{1}{4} = \dfrac{3}{12}$`),
      L(r`Now add the twelfths: $8 + 3$`, r`Jetzt die Zwölftel addieren: $8 + 3$`),
    ],
    steps: [
      L('Common denominator: the least common multiple of 3 and 4 is 12.', 'Gemeinsamer Nenner: Das kleinste gemeinsame Vielfache von 3 und 4 ist 12.'),
      L(r`Expand both: $\dfrac{8}{12} + \dfrac{3}{12}$`, r`Beide erweitern: $\dfrac{8}{12} + \dfrac{3}{12}$`),
      L(r`Add the numerators: $\dfrac{11}{12}$`, r`Zähler addieren: $\dfrac{11}{12}$`),
    ],
    misconceptions: [
      {
        id: 'add-denominators',
        kind: 'concept',
        answers: ['3/7'],
        feedback: L(
          'Adding top and bottom separately does not work for fractions. Try making twelfths first.',
          'Oben und unten getrennt addieren funktioniert bei Brüchen nicht. Mach zuerst Zwölftel daraus.',
        ),
      },
      {
        id: 'expand-slip',
        kind: 'slip',
        answers: ['10/12', '9/12'],
        feedback: L(
          'Very close! Your method is right. Check how you expanded each fraction.',
          'Ganz nah dran! Dein Weg stimmt. Prüfe noch einmal, wie du die Brüche erweitert hast.',
        ),
      },
    ],
    visual: { type: 'fraction-bars', fractions: [[2, 3], [1, 4]] },
  },
  {
    id: 'frac-4',
    skill: 'fractions',
    difficulty: 2,
    prompt: L(r`Calculate $\dfrac{5}{6} - \dfrac{1}{4}$`, r`Berechne $\dfrac{5}{6} - \dfrac{1}{4}$`),
    answer: { kind: 'fraction', num: 7, den: 12 },
    hints: [
      L('Find a denominator that works for 6 and 4.', 'Finde einen Nenner, der zu 6 und 4 passt.'),
      L(r`$\dfrac{5}{6} = \dfrac{10}{12}$ and $\dfrac{1}{4} = \dfrac{3}{12}$`, r`$\dfrac{5}{6} = \dfrac{10}{12}$ und $\dfrac{1}{4} = \dfrac{3}{12}$`),
      L(r`$10 - 3 = ?$ twelfths`, r`$10 - 3 = ?$ Zwölftel`),
    ],
    steps: [
      L('Common denominator of 6 and 4: 12.', 'Gemeinsamer Nenner von 6 und 4: 12.'),
      L(r`$\dfrac{10}{12} - \dfrac{3}{12}$`, r`$\dfrac{10}{12} - \dfrac{3}{12}$`),
      L(r`$= \dfrac{7}{12}$`, r`$= \dfrac{7}{12}$`),
    ],
    misconceptions: [
      {
        id: 'subtract-denominators',
        kind: 'concept',
        answers: ['4/2', '2'],
        feedback: L(
          'Subtracting the denominators changes the size of the pieces. Make twelfths first.',
          'Wenn du die Nenner subtrahierst, ändert sich die Größe der Stücke. Mach zuerst Zwölftel.',
        ),
      },
      {
        id: 'sign-slip',
        kind: 'slip',
        answers: ['13/12'],
        feedback: L('You added instead of subtracting. Look at the operator again.', 'Du hast addiert statt subtrahiert. Schau noch einmal auf das Rechenzeichen.'),
      },
    ],
  },
  {
    id: 'frac-5',
    skill: 'fractions',
    difficulty: 3,
    prompt: L(r`Calculate $1\tfrac{1}{2} + \dfrac{3}{8}$`, r`Berechne $1\tfrac{1}{2} + \dfrac{3}{8}$`),
    answer: { kind: 'fraction', num: 15, den: 8 },
    hints: [
      L('Turn the mixed number into an improper fraction first.', 'Wandle die gemischte Zahl zuerst in einen unechten Bruch um.'),
      L(r`$1\tfrac{1}{2} = \dfrac{3}{2} = \dfrac{12}{8}$`, r`$1\tfrac{1}{2} = \dfrac{3}{2} = \dfrac{12}{8}$`),
      L(r`$\dfrac{12}{8} + \dfrac{3}{8}$`, r`$\dfrac{12}{8} + \dfrac{3}{8}$`),
    ],
    steps: [
      L(r`Mixed number to fraction: $1\tfrac{1}{2} = \dfrac{3}{2}$`, r`Gemischte Zahl als Bruch: $1\tfrac{1}{2} = \dfrac{3}{2}$`),
      L(r`Expand to eighths: $\dfrac{3}{2} = \dfrac{12}{8}$`, r`In Achtel erweitern: $\dfrac{3}{2} = \dfrac{12}{8}$`),
      L(r`Add: $\dfrac{15}{8} = 1\tfrac{7}{8}$`, r`Addieren: $\dfrac{15}{8} = 1\tfrac{7}{8}$`),
    ],
    misconceptions: [
      {
        id: 'add-denominators',
        kind: 'concept',
        answers: ['4/10'],
        feedback: L('Careful: denominators are never added. Use eighths for both.', 'Vorsicht: Nenner werden nie addiert. Nimm für beide Achtel.'),
      },
      {
        id: 'mixed-drop-whole',
        kind: 'slip',
        answers: ['7/8'],
        feedback: L('Almost! You forgot the whole number 1.', 'Fast! Du hast die ganze Zahl 1 vergessen.'),
      },
    ],
  },

  /* ---------------------------- Integers ---------------------------- */
  {
    id: 'int-1',
    skill: 'integers',
    difficulty: 1,
    prompt: L(r`Calculate $-3 + 7$`, r`Berechne $-3 + 7$`),
    answer: { kind: 'number', value: 4 },
    hints: [
      L('Start at −3 on the number line.', 'Starte bei −3 auf dem Zahlenstrahl.'),
      L('Adding 7 means moving 7 steps to the right.', 'Plus 7 heißt: 7 Schritte nach rechts.'),
      L('3 steps take you to 0, then 4 more.', '3 Schritte bringen dich zur 0, dann noch 4.'),
    ],
    steps: [
      L('Place −3 on the number line.', 'Markiere −3 auf dem Zahlenstrahl.'),
      L('Move 7 steps to the right: 3 steps reach 0.', 'Gehe 7 Schritte nach rechts: Nach 3 Schritten bist du bei 0.'),
      L('4 more steps: you land on 4.', 'Noch 4 Schritte: Du landest bei 4.'),
    ],
    misconceptions: [
      {
        id: 'sign-slip',
        kind: 'slip',
        answers: ['-4'],
        feedback: L('Right distance, wrong side of zero. 7 is bigger than 3.', 'Richtiger Abstand, falsche Seite der Null. 7 ist größer als 3.'),
      },
      {
        id: 'add-absolute',
        kind: 'concept',
        answers: ['10', '-10'],
        feedback: L('Negative and positive pull in opposite directions. Use the number line.', 'Minus und Plus ziehen in entgegengesetzte Richtungen. Nutze den Zahlenstrahl.'),
      },
    ],
    visual: { type: 'number-line', from: -5, to: 6, marks: [-3, 4] },
  },
  {
    id: 'int-2',
    skill: 'integers',
    difficulty: 1,
    prompt: L(r`Calculate $5 - 9$`, r`Berechne $5 - 9$`),
    answer: { kind: 'number', value: -4 },
    hints: [
      L('You take away more than you have. Will the result be above or below 0?', 'Du nimmst mehr weg, als du hast. Liegt das Ergebnis über oder unter 0?'),
      L('From 5, five steps left take you to 0.', 'Von 5 bringen dich fünf Schritte nach links zur 0.'),
      L('Four more steps left.', 'Noch vier Schritte nach links.'),
    ],
    steps: [
      L('Start at 5.', 'Starte bei 5.'),
      L('Subtracting 9 means 9 steps to the left; after 5 steps you reach 0.', 'Minus 9 heißt 9 Schritte nach links; nach 5 Schritten bist du bei 0.'),
      L('4 steps remain: the answer is −4.', 'Es bleiben 4 Schritte: Das Ergebnis ist −4.'),
    ],
    misconceptions: [
      {
        id: 'sign-slip',
        kind: 'slip',
        answers: ['4'],
        feedback: L('The size is right, but check the sign: 9 is bigger than 5.', 'Der Betrag stimmt, aber prüfe das Vorzeichen: 9 ist größer als 5.'),
      },
    ],
    visual: { type: 'number-line', from: -6, to: 6, marks: [5, -4] },
  },
  {
    id: 'int-3',
    skill: 'integers',
    difficulty: 2,
    prompt: L(r`Calculate $(-6) \cdot (-4)$`, r`Berechne $(-6) \cdot (-4)$`),
    answer: { kind: 'number', value: 24 },
    hints: [
      L('First multiply without signs.', 'Multipliziere zuerst ohne Vorzeichen.'),
      L('Minus times minus gives …?', 'Minus mal Minus ergibt …?'),
      L(r`$6 \cdot 4 = 24$, and the sign is positive.`, r`$6 \cdot 4 = 24$, und das Vorzeichen ist positiv.`),
    ],
    steps: [
      L(r`Multiply the absolute values: $6 \cdot 4 = 24$`, r`Beträge multiplizieren: $6 \cdot 4 = 24$`),
      L('Two negative signs: the result is positive.', 'Zwei negative Vorzeichen: Das Ergebnis ist positiv.'),
      L(r`$(-6)\cdot(-4) = 24$`, r`$(-6)\cdot(-4) = 24$`),
    ],
    misconceptions: [
      {
        id: 'sign-rule',
        kind: 'concept',
        answers: ['-24'],
        feedback: L('Sign rule: minus times minus gives plus.', 'Vorzeichenregel: Minus mal Minus ergibt Plus.'),
      },
      {
        id: 'add-instead',
        kind: 'slip',
        answers: ['-10', '10'],
        feedback: L('That is the sum. Here we multiply.', 'Das ist die Summe. Hier wird multipliziert.'),
      },
    ],
  },
  {
    id: 'int-4',
    skill: 'integers',
    difficulty: 2,
    prompt: L(r`Calculate $-12 \div 3$`, r`Berechne $-12 : 3$`),
    answer: { kind: 'number', value: -4 },
    hints: [
      L('Divide without the sign first.', 'Teile zuerst ohne Vorzeichen.'),
      L('Minus divided by plus gives …?', 'Minus geteilt durch Plus ergibt …?'),
      L(r`$12 \div 3 = 4$, the result is negative.`, r`$12 : 3 = 4$, das Ergebnis ist negativ.`),
    ],
    steps: [
      L(r`$12 \div 3 = 4$`, r`$12 : 3 = 4$`),
      L('Different signs: the result is negative.', 'Unterschiedliche Vorzeichen: Das Ergebnis ist negativ.'),
      L('Answer: −4', 'Ergebnis: −4'),
    ],
    misconceptions: [
      {
        id: 'sign-slip',
        kind: 'slip',
        answers: ['4'],
        feedback: L('Check the sign: negative divided by positive.', 'Prüfe das Vorzeichen: negativ geteilt durch positiv.'),
      },
    ],
  },
  {
    id: 'int-5',
    skill: 'integers',
    difficulty: 3,
    prompt: L(r`Calculate $-2 - (-8) + 3$`, r`Berechne $-2 - (-8) + 3$`),
    answer: { kind: 'number', value: 9 },
    hints: [
      L('Subtracting a negative number is the same as …', 'Eine negative Zahl subtrahieren ist dasselbe wie …'),
      L(r`$-(-8) = +8$, so you get $-2 + 8 + 3$`, r`$-(-8) = +8$, also $-2 + 8 + 3$`),
      L(r`$-2 + 8 = 6$, then $+3$`, r`$-2 + 8 = 6$, dann $+3$`),
    ],
    steps: [
      L(r`Rewrite: $-(-8) = +8$`, r`Umschreiben: $-(-8) = +8$`),
      L(r`$-2 + 8 = 6$`, r`$-2 + 8 = 6$`),
      L(r`$6 + 3 = 9$`, r`$6 + 3 = 9$`),
    ],
    misconceptions: [
      {
        id: 'double-negative',
        kind: 'concept',
        answers: ['-7'],
        feedback: L('Minus a negative number means adding it: −(−8) = +8.', 'Minus eine negative Zahl heißt addieren: −(−8) = +8.'),
      },
      {
        id: 'sign-slip',
        kind: 'slip',
        answers: ['3', '-13'],
        feedback: L('Close: re-check one of the signs step by step.', 'Nah dran: Prüfe die Vorzeichen Schritt für Schritt.'),
      },
    ],
  },

  /* ---------------------------- Equations ---------------------------- */
  {
    id: 'eq-1',
    skill: 'equations',
    difficulty: 1,
    prompt: L(r`Solve for $x$: $\;x + 7 = 12$`, r`Löse nach $x$ auf: $\;x + 7 = 12$`),
    answer: { kind: 'number', value: 5 },
    hints: [
      L('Which number plus 7 gives 12?', 'Welche Zahl plus 7 ergibt 12?'),
      L('Undo the +7 on both sides.', 'Mach das +7 auf beiden Seiten rückgängig.'),
      L(r`$x = 12 - 7$`, r`$x = 12 - 7$`),
    ],
    steps: [
      L(r`Start: $x + 7 = 12$`, r`Start: $x + 7 = 12$`),
      L(r`Subtract 7 on both sides: $x = 12 - 7$`, r`Auf beiden Seiten 7 abziehen: $x = 12 - 7$`),
      L(r`$x = 5$`, r`$x = 5$`),
    ],
    misconceptions: [
      {
        id: 'wrong-inverse',
        kind: 'concept',
        answers: ['19'],
        feedback: L('To undo +7, subtract 7 (do the opposite).', 'Um +7 rückgängig zu machen, ziehst du 7 ab (Umkehroperation).'),
      },
    ],
    visual: { type: 'balance', left: 'x + 7', right: '12' },
  },
  {
    id: 'eq-2',
    skill: 'equations',
    difficulty: 1,
    prompt: L(r`Solve for $x$: $\;3x = 18$`, r`Löse nach $x$ auf: $\;3x = 18$`),
    answer: { kind: 'number', value: 6 },
    hints: [
      L(r`$3x$ means $3 \cdot x$.`, r`$3x$ bedeutet $3 \cdot x$.`),
      L('Divide both sides by 3.', 'Teile beide Seiten durch 3.'),
      L(r`$x = 18 \div 3$`, r`$x = 18 : 3$`),
    ],
    steps: [
      L(r`$3x = 18$ means three equal parts make 18.`, r`$3x = 18$ heißt: Drei gleiche Teile ergeben 18.`),
      L('Divide both sides by 3.', 'Beide Seiten durch 3 teilen.'),
      L(r`$x = 6$`, r`$x = 6$`),
    ],
    misconceptions: [
      {
        id: 'wrong-inverse',
        kind: 'concept',
        answers: ['15', '54', '21'],
        feedback: L('3x is a multiplication. Undo it by dividing by 3.', '3x ist eine Multiplikation. Mach sie rückgängig, indem du durch 3 teilst.'),
      },
    ],
    visual: { type: 'balance', left: '3x', right: '18' },
  },
  {
    id: 'eq-3',
    skill: 'equations',
    difficulty: 2,
    prompt: L(r`Solve for $x$: $\;2x + 5 = 17$`, r`Löse nach $x$ auf: $\;2x + 5 = 17$`),
    answer: { kind: 'number', value: 6 },
    hints: [
      L('Get rid of the +5 first.', 'Werde zuerst das +5 los.'),
      L(r`$2x = 12$`, r`$2x = 12$`),
      L('Now divide by 2.', 'Jetzt durch 2 teilen.'),
    ],
    steps: [
      L(r`Subtract 5: $2x = 12$`, r`Minus 5: $2x = 12$`),
      L(r`Divide by 2: $x = 6$`, r`Durch 2 teilen: $x = 6$`),
      L(r`Check: $2 \cdot 6 + 5 = 17$ ✓`, r`Probe: $2 \cdot 6 + 5 = 17$ ✓`),
    ],
    misconceptions: [
      {
        id: 'forgot-divide',
        kind: 'slip',
        answers: ['12'],
        feedback: L('You found 2x = 12. One step left: what is x?', 'Du hast 2x = 12 gefunden. Ein Schritt fehlt noch: Was ist x?'),
      },
      {
        id: 'order-of-steps',
        kind: 'concept',
        answers: ['11', '8.5', '3.5'],
        feedback: L('Undo the addition first, then the multiplication.', 'Mach zuerst die Addition rückgängig, dann die Multiplikation.'),
      },
    ],
    visual: { type: 'balance', left: '2x + 5', right: '17' },
  },
  {
    id: 'eq-4',
    skill: 'equations',
    difficulty: 2,
    prompt: L(r`Solve for $x$: $\;5x - 3 = 2x + 9$`, r`Löse nach $x$ auf: $\;5x - 3 = 2x + 9$`),
    answer: { kind: 'number', value: 4 },
    hints: [
      L('Collect all x on one side.', 'Bring alle x auf eine Seite.'),
      L(r`Subtract $2x$: $3x - 3 = 9$`, r`Minus $2x$: $3x - 3 = 9$`),
      L(r`$3x = 12$`, r`$3x = 12$`),
    ],
    steps: [
      L(r`$-2x$ on both sides: $3x - 3 = 9$`, r`Beidseitig $-2x$: $3x - 3 = 9$`),
      L(r`$+3$ on both sides: $3x = 12$`, r`Beidseitig $+3$: $3x = 12$`),
      L(r`Divide by 3: $x = 4$`, r`Durch 3 teilen: $x = 4$`),
    ],
    misconceptions: [
      {
        id: 'sign-slip',
        kind: 'slip',
        answers: ['2'],
        feedback: L('Check the step with −3: moving it across gives +3.', 'Prüfe den Schritt mit −3: Auf die andere Seite gebracht wird es +3.'),
      },
      {
        id: 'collect-wrong',
        kind: 'concept',
        answers: ['-4'],
        feedback: L('When x moves to the other side, its sign changes too.', 'Wenn x auf die andere Seite wechselt, ändert sich auch das Vorzeichen.'),
      },
    ],
  },
  {
    id: 'eq-5',
    skill: 'equations',
    difficulty: 3,
    prompt: L(r`Solve for $x$: $\;3(x - 2) = 2x + 4$`, r`Löse nach $x$ auf: $\;3(x - 2) = 2x + 4$`),
    answer: { kind: 'number', value: 10 },
    hints: [
      L('Expand the bracket first.', 'Löse zuerst die Klammer auf.'),
      L(r`$3x - 6 = 2x + 4$`, r`$3x - 6 = 2x + 4$`),
      L(r`$x - 6 = 4$`, r`$x - 6 = 4$`),
    ],
    steps: [
      L(r`Expand: $3x - 6 = 2x + 4$`, r`Ausmultiplizieren: $3x - 6 = 2x + 4$`),
      L(r`Subtract $2x$: $x - 6 = 4$`, r`Minus $2x$: $x - 6 = 4$`),
      L(r`Add 6: $x = 10$`, r`Plus 6: $x = 10$`),
    ],
    misconceptions: [
      {
        id: 'bracket-partial',
        kind: 'concept',
        answers: ['6'],
        feedback: L('The 3 multiplies everything in the bracket: 3·x and 3·2.', 'Die 3 wird mit allem in der Klammer multipliziert: 3·x und 3·2.'),
      },
      {
        id: 'sign-slip',
        kind: 'slip',
        answers: ['-2', '-10'],
        feedback: L('Your steps are close. Check the signs when moving terms.', 'Deine Schritte sind nah dran. Prüfe die Vorzeichen beim Umstellen.'),
      },
    ],
  },

  /* ---------------------------- Percent ---------------------------- */
  {
    id: 'pct-1',
    skill: 'percent',
    difficulty: 1,
    prompt: L(r`What is $10\%$ of $250$?`, r`Wie viel sind $10\,\%$ von $250$?`),
    answer: { kind: 'number', value: 25 },
    hints: [
      L('10% is one tenth.', '10 % ist ein Zehntel.'),
      L(r`$250 \div 10$`, r`$250 : 10$`),
      L('Remove one zero.', 'Streiche eine Null.'),
    ],
    steps: [
      L(r`$10\% = \dfrac{1}{10}$`, r`$10\,\% = \dfrac{1}{10}$`),
      L(r`$250 \div 10 = 25$`, r`$250 : 10 = 25$`),
    ],
    misconceptions: [
      {
        id: 'multiply-instead',
        kind: 'concept',
        answers: ['2500'],
        feedback: L('Taking 10% makes the number smaller. Divide by 10.', '10 % davon macht die Zahl kleiner. Teile durch 10.'),
      },
      {
        id: 'decimal-slip',
        kind: 'slip',
        answers: ['2.5'],
        feedback: L('Check where the decimal point goes.', 'Prüfe, wo das Komma hingehört.'),
      },
    ],
    visual: { type: 'percent-grid', percent: 10 },
  },
  {
    id: 'pct-2',
    skill: 'percent',
    difficulty: 1,
    prompt: L(r`What is $25\%$ of $80$?`, r`Wie viel sind $25\,\%$ von $80$?`),
    answer: { kind: 'number', value: 20 },
    hints: [
      L('25% is a quarter.', '25 % ist ein Viertel.'),
      L(r`$80 \div 4$`, r`$80 : 4$`),
      L('Half of 80 is 40, half of that is …', 'Die Hälfte von 80 ist 40, davon die Hälfte ist …'),
    ],
    steps: [
      L(r`$25\% = \dfrac{1}{4}$`, r`$25\,\% = \dfrac{1}{4}$`),
      L(r`$80 \div 4 = 20$`, r`$80 : 4 = 20$`),
    ],
    misconceptions: [
      {
        id: 'multiply-instead',
        kind: 'concept',
        answers: ['320', '2000'],
        feedback: L('A percentage of a number is a part of it, so it is smaller.', 'Ein Prozentsatz einer Zahl ist ein Teil davon, also kleiner.'),
      },
      {
        id: 'wrong-fraction',
        kind: 'slip',
        answers: ['40'],
        feedback: L('That is 50%. Take half once more.', 'Das sind 50 %. Halbiere noch einmal.'),
      },
    ],
    visual: { type: 'percent-grid', percent: 25 },
  },
  {
    id: 'pct-3',
    skill: 'percent',
    difficulty: 2,
    prompt: L(
      r`A jacket costs €40 and is reduced by $15\%$. What is the new price in €?`,
      r`Eine Jacke kostet 40 € und wird um $15\,\%$ reduziert. Wie viel kostet sie jetzt (in €)?`,
    ),
    answer: { kind: 'number', value: 34, unit: '€' },
    hints: [
      L('First find 15% of €40.', 'Berechne zuerst 15 % von 40 €.'),
      L('10% is €4, 5% is €2, so 15% is €6.', '10 % sind 4 €, 5 % sind 2 €, also sind 15 % 6 €.'),
      L('Subtract the discount from €40.', 'Ziehe den Rabatt von 40 € ab.'),
    ],
    steps: [
      L(r`$15\%$ of $40 = 6$`, r`$15\,\%$ von $40 = 6$`),
      L(r`$40 - 6 = 34$`, r`$40 - 6 = 34$`),
      L(r`Shortcut: $40 \cdot 0.85 = 34$`, r`Abkürzung: $40 \cdot 0{,}85 = 34$`),
    ],
    misconceptions: [
      {
        id: 'stopped-at-discount',
        kind: 'slip',
        answers: ['6'],
        feedback: L('€6 is the discount. What does the jacket cost now?', '6 € ist der Rabatt. Was kostet die Jacke jetzt?'),
      },
      {
        id: 'percent-as-euro',
        kind: 'concept',
        answers: ['25'],
        feedback: L('15% is not €15. Find 15% of 40 first.', '15 % sind nicht 15 €. Berechne zuerst 15 % von 40.'),
      },
      {
        id: 'added-discount',
        kind: 'slip',
        answers: ['46'],
        feedback: L('Reduced means the price goes down.', 'Reduziert heißt: Der Preis wird kleiner.'),
      },
    ],
  },
  {
    id: 'pct-4',
    skill: 'percent',
    difficulty: 2,
    prompt: L(
      r`$18$ of $24$ students passed. What percentage is that?`,
      r`$18$ von $24$ Schülerinnen und Schülern haben bestanden. Wie viel Prozent sind das?`,
    ),
    answer: { kind: 'number', value: 75, unit: '%' },
    hints: [
      L(r`Write it as a fraction: $\dfrac{18}{24}$`, r`Schreibe es als Bruch: $\dfrac{18}{24}$`),
      L(r`Simplify: $\dfrac{18}{24} = \dfrac{3}{4}$`, r`Kürzen: $\dfrac{18}{24} = \dfrac{3}{4}$`),
      L('Three quarters as a percentage?', 'Drei Viertel in Prozent?'),
    ],
    steps: [
      L(r`$\dfrac{18}{24} = \dfrac{3}{4}$`, r`$\dfrac{18}{24} = \dfrac{3}{4}$`),
      L(r`$\dfrac{3}{4} = 0.75 = 75\%$`, r`$\dfrac{3}{4} = 0{,}75 = 75\,\%$`),
    ],
    misconceptions: [
      {
        id: 'decimal-not-percent',
        kind: 'slip',
        answers: ['0.75'],
        feedback: L('Correct as a decimal! Now write it as a percentage.', 'Als Dezimalzahl richtig! Jetzt noch in Prozent.'),
      },
      {
        id: 'inverse-ratio',
        kind: 'concept',
        answers: ['133.3', '133.33', '133'],
        feedback: L('Divide the part by the whole: 18 ÷ 24.', 'Teile den Anteil durch das Ganze: 18 : 24.'),
      },
    ],
  },
  {
    id: 'pct-5',
    skill: 'percent',
    difficulty: 3,
    prompt: L(
      r`A price of €100 rises by $20\%$, then falls by $20\%$. What is the final price in €?`,
      r`Ein Preis von 100 € steigt um $20\,\%$ und sinkt danach um $20\,\%$. Wie hoch ist der Endpreis (in €)?`,
    ),
    answer: { kind: 'number', value: 96, unit: '€' },
    hints: [
      L('After the increase the price is €120.', 'Nach der Erhöhung kostet es 120 €.'),
      L('The 20% decrease is calculated from €120, not €100.', 'Die 20 % Senkung wird von 120 € berechnet, nicht von 100 €.'),
      L(r`$20\%$ of $120 = 24$`, r`$20\,\%$ von $120 = 24$`),
    ],
    steps: [
      L(r`$100 \cdot 1.2 = 120$`, r`$100 \cdot 1{,}2 = 120$`),
      L(r`$120 \cdot 0.8 = 96$`, r`$120 \cdot 0{,}8 = 96$`),
      L('Up and down by the same % does not cancel out.', 'Gleich viel % rauf und runter hebt sich nicht auf.'),
    ],
    misconceptions: [
      {
        id: 'percent-cancel',
        kind: 'concept',
        answers: ['100'],
        feedback: L(
          'Tempting! But the second 20% is taken from a bigger base (€120).',
          'Verlockend! Aber die zweiten 20 % beziehen sich auf einen größeren Grundwert (120 €).',
        ),
      },
    ],
  },
];

export const TASKS_BY_ID: Record<string, Task> = Object.fromEntries(TASKS.map((t) => [t.id, t]));

export function tasksForSkill(skill: Task['skill']): Task[] {
  return TASKS.filter((t) => t.skill === skill);
}
