"""k-log2 · Decisiones y bucles en C: conditions, loops, sentinel input, functions."""

from backend.content.base import Exercise, L, R

COURSE = "k-log2"
HEAD = "#include <stdio.h>\n\nint main() {\n"

EXERCISES = [
    Exercise(
        slug="log2-par",
        course=COURSE,
        level=1,
        lang="c",
        minutes=8,
        title=L("¿Par o impar?", "Parell o senar?", "Even or odd?"),
        statement=L(
            "Lee un número entero (puede ser negativo) y muestra «par» o «impar».",
            "Llegeix un nombre enter (pot ser negatiu) i mostra «par» o «impar».",
            "Read an integer (it may be negative) and print «par» or «impar».",
        ),
        objectives=[
            L("Usar if / else.", "Fer servir if / else.", "Use if / else."),
            L("Comprobar la paridad con %.", "Comprovar la paritat amb %.", "Check parity with %."),
        ],
        concepts=["if", "modulo"],
        starter=HEAD + '    int n;\n    scanf("%d", &n);\n    \n    return 0;\n}\n',
        solution=HEAD
        + '    int n;\n    scanf("%d", &n);\n    if (n % 2 == 0) {\n        printf("par\\n");\n    } else {\n        printf("impar\\n");\n    }\n    return 0;\n}\n',
        inputs=["4", "7", "-3", "0", "-10"],
        requirements=[R("if", "uses", L("Usa un bloque if", "Fa servir un bloc if", "Uses an if block"), node="if")],
        hints=[
            L(
                "Un número es par si el resto de dividirlo entre 2 es 0.",
                "Un nombre és parell si el residu de dividir-lo entre 2 és 0.",
                "A number is even when the remainder of dividing it by 2 is 0.",
            ),
            L(
                "La condición es n % 2 == 0 (con dos =, porque comparas).",
                "La condició és n % 2 == 0 (amb dos =, perquè compares).",
                "The condition is n % 2 == 0 (two =, because you compare).",
            ),
            L(
                "Con -3 el resto es -1, no 1: por eso es mejor comparar con 0 que con 1.",
                "Amb -3 el residu és -1, no 1: per això és millor comparar amb 0 que amb 1.",
                "With -3 the remainder is -1, not 1: that's why comparing with 0 is safer than with 1.",
            ),
        ],
    ),
    Exercise(
        slug="log2-semaforo",
        course=COURSE,
        level=2,
        lang="c",
        minutes=12,
        title=L("El semáforo gatuno", "El semàfor gatuní", "The kitty traffic light"),
        statement=L(
            "Lee una letra: V (verde), A (ámbar) o R (rojo), en mayúscula o minúscula, y muestra:\nV → Cruza con cuidado\nA → Espera, va a cambiar\nR → Quieto, gatito\nCualquier otra → Color desconocido",
            "Llegeix una lletra: V (verd), A (ambre) o R (vermell), en majúscula o minúscula, i mostra:\nV → Cruza con cuidado\nA → Espera, va a cambiar\nR → Quieto, gatito\nQualsevol altra → Color desconocido",
            "Read a letter: V (green), A (amber) or R (red), upper or lower case, and print:\nV → Cruza con cuidado\nA → Espera, va a cambiar\nR → Quieto, gatito\nAnything else → Color desconocido",
        ),
        objectives=[
            L("Leer un carácter con %c.", "Llegir un caràcter amb %c.", "Read a character with %c."),
            L("Encadenar if / else if / else.", "Encadenar if / else if / else.", "Chain if / else if / else."),
            L("Combinar condiciones con ||.", "Combinar condicions amb ||.", "Combine conditions with ||."),
        ],
        concepts=["char", "else-if", "logic"],
        starter=HEAD + '    char luz;\n    scanf(" %c", &luz);\n    \n    return 0;\n}\n',
        solution=HEAD
        + "    char luz;\n    scanf(\" %c\", &luz);\n    if (luz == 'V' || luz == 'v') {\n        printf(\"Cruza con cuidado\\n\");\n    } else if (luz == 'A' || luz == 'a') {\n        printf(\"Espera, va a cambiar\\n\");\n    } else if (luz == 'R' || luz == 'r') {\n        printf(\"Quieto, gatito\\n\");\n    } else {\n        printf(\"Color desconocido\\n\");\n    }\n    return 0;\n}\n",
        inputs=["V", "r", "a", "X", "R"],
        requirements=[
            R("elseif", "uses", L("Usa if con else if", "Fa servir if amb else if", "Uses if with else if"), node="if"),
            R("or", "operator", L("Usa el operador ||", "Fa servir l'operador ||", "Uses the || operator"), op="||"),
        ],
        hints=[
            L(
                "Los caracteres se comparan entre comillas simples: luz == 'V'.",
                "Els caràcters es comparen entre cometes simples: luz == 'V'.",
                "Characters are compared in single quotes: luz == 'V'.",
            ),
            L(
                "Para aceptar mayúscula y minúscula: luz == 'V' || luz == 'v'.",
                "Per acceptar majúscula i minúscula: luz == 'V' || luz == 'v'.",
                "To accept both cases: luz == 'V' || luz == 'v'.",
            ),
            L(
                "Pulsa + en el bloque if para añadir los else if y el else final.",
                "Prem + al bloc if per afegir els else if i l'else final.",
                "Press + on the if block to add the else ifs and the final else.",
            ),
        ],
    ),
    Exercise(
        slug="log2-bisiesto",
        course=COURSE,
        level=3,
        lang="c",
        minutes=15,
        title=L("¿Año bisiesto?", "Any de traspàs?", "Leap year?"),
        statement=L(
            "Lee un año y muestra «bisiesto» o «no bisiesto». Un año es bisiesto si es divisible entre 4, excepto los divisibles entre 100, que solo lo son si también son divisibles entre 400.",
            "Llegeix un any i mostra «bisiesto» o «no bisiesto». Un any és de traspàs si és divisible entre 4, excepte els divisibles entre 100, que només ho són si també són divisibles entre 400.",
            "Read a year and print «bisiesto» or «no bisiesto». A year is a leap year if it's divisible by 4, except years divisible by 100, which are leap years only if they're also divisible by 400.",
        ),
        objectives=[
            L(
                "Traducir una regla con excepciones a una condición.",
                "Traduir una regla amb excepcions a una condició.",
                "Turn a rule with exceptions into a condition.",
            ),
            L(
                "Combinar && y || con paréntesis.",
                "Combinar && i || amb parèntesis.",
                "Combine && and || with parentheses.",
            ),
        ],
        concepts=["logic", "modulo", "if"],
        starter=HEAD + '    int anio;\n    scanf("%d", &anio);\n    \n    return 0;\n}\n',
        solution=HEAD
        + '    int anio;\n    scanf("%d", &anio);\n    if ((anio % 4 == 0 && anio % 100 != 0) || anio % 400 == 0) {\n        printf("bisiesto\\n");\n    } else {\n        printf("no bisiesto\\n");\n    }\n    return 0;\n}\n',
        inputs=["2024", "1900", "2000", "2023", "2100", "1600"],
        requirements=[
            R("and", "operator", L("Usa &&", "Fa servir &&", "Uses &&"), op="&&"),
            R("or", "operator", L("Usa ||", "Fa servir ||", "Uses ||"), op="||"),
        ],
        hints=[
            L(
                "Hay dos formas de ser bisiesto: (divisible entre 4 Y no entre 100) O divisible entre 400.",
                "Hi ha dues maneres de ser de traspàs: (divisible entre 4 I no entre 100) O divisible entre 400.",
                "There are two ways to be a leap year: (divisible by 4 AND not by 100) OR divisible by 400.",
            ),
            L(
                "«No divisible entre 100» se escribe anio % 100 != 0.",
                "«No divisible entre 100» s'escriu anio % 100 != 0.",
                "“Not divisible by 100” is anio % 100 != 0.",
            ),
            L(
                "Prueba tu programa con 1900 (no) y 2000 (sí): son las trampas típicas.",
                "Prova el programa amb 1900 (no) i 2000 (sí): són els paranys típics.",
                "Test with 1900 (no) and 2000 (yes): they're the classic traps.",
            ),
        ],
    ),
    Exercise(
        slug="log2-adivina",
        course=COURSE,
        level=4,
        lang="c",
        minutes=25,
        title=L("Adivina el ovillo", "Endevina el cabdell", "Guess the yarn ball"),
        statement=L(
            "La primera línea tiene el número secreto. Después vienen intentos, uno por línea. Para cada intento muestra «Mayor» si el secreto es mayor, «Menor» si es menor. Cuando acierte, muestra «¡Correcto en N intentos!» y termina. Si se acaban los intentos sin acertar, muestra «Sin acertar tras N intentos».",
            "La primera línia té el número secret. Després vénen intents, un per línia. Per a cada intent mostra «Mayor» si el secret és més gran, «Menor» si és més petit. Quan l'encerti, mostra «¡Correcto en N intentos!» i acaba. Si s'acaben els intents sense encertar, mostra «Sin acertar tras N intentos».",
            "The first line holds the secret number. Then come guesses, one per line. For each guess print «Mayor» if the secret is greater, «Menor» if it's smaller. When it's right print «¡Correcto en N intentos!» and stop. If the guesses run out, print «Sin acertar tras N intentos».",
        ),
        objectives=[
            L(
                "Repetir con while hasta una condición de parada.",
                "Repetir amb while fins a una condició d'aturada.",
                "Repeat with while until a stop condition.",
            ),
            L(
                "Detectar el final de la entrada con el valor que devuelve scanf.",
                "Detectar el final de l'entrada amb el valor que retorna scanf.",
                "Detect the end of input with scanf's return value.",
            ),
            L("Llevar un contador.", "Portar un comptador.", "Keep a counter."),
        ],
        concepts=["while", "scanf-return", "break", "counter"],
        starter=HEAD
        + '    int secreto, intento;\n    int intentos = 0;\n    scanf("%d", &secreto);\n    \n    return 0;\n}\n',
        solution=HEAD
        + '    int secreto, intento;\n    int intentos = 0;\n    int acertado = 0;\n    scanf("%d", &secreto);\n    while (scanf("%d", &intento) == 1) {\n        intentos++;\n        if (intento == secreto) {\n            printf("¡Correcto en %d intentos!\\n", intentos);\n            acertado = 1;\n            break;\n        } else if (secreto > intento) {\n            printf("Mayor\\n");\n        } else {\n            printf("Menor\\n");\n        }\n    }\n    if (!acertado) {\n        printf("Sin acertar tras %d intentos\\n", intentos);\n    }\n    return 0;\n}\n',
        inputs=["42\n10\n50\n42", "7\n7", "15\n20\n10\n12", "3\n1\n2\n3\n99", "100"],
        requirements=[
            R(
                "while",
                "uses",
                L("Usa un bucle while", "Fa servir un bucle while", "Uses a while loop"),
                node=["while", "dowhile"],
            ),
            R(
                "break",
                "uses",
                L(
                    "Sale del bucle al acertar (break)",
                    "Surt del bucle en encertar (break)",
                    "Leaves the loop when right (break)",
                ),
                node="break",
            ),
        ],
        hints=[
            L(
                'scanf devuelve cuántos datos ha leído: while (scanf("%d", &intento) == 1) repite mientras queden números.',
                'scanf retorna quantes dades ha llegit: while (scanf("%d", &intento) == 1) repeteix mentre quedin números.',
                'scanf returns how many values it read: while (scanf("%d", &intento) == 1) repeats while numbers remain.',
            ),
            L(
                "Dentro, suma 1 a intentos y compara: igual → mensaje y break; si no, Mayor o Menor.",
                "A dins, suma 1 a intentos i compara: igual → missatge i break; si no, Mayor o Menor.",
                "Inside, add 1 to intentos and compare: equal → message and break; otherwise Mayor or Menor.",
            ),
            L(
                "Usa una variable acertado = 0 que pongas a 1 al acertar, para saber después del bucle si hay que mostrar «Sin acertar…».",
                "Fes servir una variable acertado = 0 que posis a 1 en encertar, per saber després del bucle si cal mostrar «Sin acertar…».",
                "Use a variable acertado = 0 set to 1 on success, so after the loop you know whether to print «Sin acertar…».",
            ),
        ],
    ),
    Exercise(
        slug="log2-primos",
        course=COURSE,
        level=5,
        lang="c",
        minutes=30,
        title=L("Primos hasta N", "Primers fins a N", "Primes up to N"),
        statement=L(
            "Lee N y muestra en una línea todos los números primos entre 2 y N separados por un espacio. En la línea siguiente muestra «Total: K». Si no hay ninguno, la primera línea queda vacía.\nTienes que escribir una función int es_primo(int n) que devuelva 1 si n es primo y 0 si no.",
            "Llegeix N i mostra en una línia tots els nombres primers entre 2 i N separats per un espai. A la línia següent mostra «Total: K». Si no n'hi ha cap, la primera línia queda buida.\nHas d'escriure una funció int es_primo(int n) que retorni 1 si n és primer i 0 si no.",
            "Read N and print on one line every prime between 2 and N separated by a space. On the next line print «Total: K». If there are none, the first line is empty.\nYou must write a function int es_primo(int n) returning 1 if n is prime and 0 otherwise.",
        ),
        objectives=[
            L(
                "Definir y llamar a una función con parámetro y retorno.",
                "Definir i cridar una funció amb paràmetre i retorn.",
                "Define and call a function with a parameter and a return value.",
            ),
            L(
                "Probar divisores solo hasta la raíz (d * d <= n).",
                "Provar divisors només fins a l'arrel (d * d <= n).",
                "Try divisors only up to the square root (d * d <= n).",
            ),
            L(
                "Controlar los separadores de la salida.",
                "Controlar els separadors de la sortida.",
                "Control output separators.",
            ),
        ],
        concepts=["functions", "return", "nested-loops"],
        starter='#include <stdio.h>\n\nint es_primo(int n) {\n    return 0;\n}\n\nint main() {\n    int n;\n    scanf("%d", &n);\n    \n    return 0;\n}\n',
        solution='#include <stdio.h>\n\nint es_primo(int n) {\n    if (n < 2) {\n        return 0;\n    }\n    for (int d = 2; d * d <= n; d++) {\n        if (n % d == 0) {\n            return 0;\n        }\n    }\n    return 1;\n}\n\nint main() {\n    int n;\n    scanf("%d", &n);\n    int total = 0;\n    for (int i = 2; i <= n; i++) {\n        if (es_primo(i)) {\n            if (total > 0) {\n                printf(" ");\n            }\n            printf("%d", i);\n            total++;\n        }\n    }\n    printf("\\n");\n    printf("Total: %d\\n", total);\n    return 0;\n}\n',
        inputs=["20", "2", "1", "50", "97"],
        requirements=[
            R(
                "func",
                "function",
                L("Define int es_primo(int n)", "Defineix int es_primo(int n)", "Defines int es_primo(int n)"),
                name="es_primo",
                params=1,
            ),
            R("call", "calls", L("Llama a es_primo", "Crida es_primo", "Calls es_primo"), name="es_primo"),
        ],
        hints=[
            L(
                "En es_primo: los números menores que 2 no son primos (return 0).",
                "A es_primo: els nombres més petits que 2 no són primers (return 0).",
                "In es_primo: numbers below 2 aren't prime (return 0).",
            ),
            L(
                "Prueba divisores d desde 2 mientras d * d <= n; si n % d == 0, no es primo. Si ninguno divide, return 1.",
                "Prova divisors d des de 2 mentre d * d <= n; si n % d == 0, no és primer. Si cap no divideix, return 1.",
                "Try divisors d from 2 while d * d <= n; if n % d == 0 it isn't prime. If none divides, return 1.",
            ),
            L(
                "Para no dejar un espacio al principio, escribe el espacio antes de cada primo excepto el primero (cuando total > 0).",
                "Per no deixar un espai al principi, escriu l'espai abans de cada primer excepte el primer (quan total > 0).",
                "To avoid a leading space, print the space before each prime except the first one (when total > 0).",
            ),
        ],
    ),
    Exercise(
        slug="log2-collatz",
        course=COURSE,
        level=6,
        lang="c",
        minutes=35,
        title=L("El hilo de Collatz más largo", "El fil de Collatz més llarg", "The longest Collatz thread"),
        statement=L(
            "La secuencia de Collatz de un número: si es par se divide entre 2; si es impar se multiplica por 3 y se suma 1; se repite hasta llegar a 1. Los pasos son las operaciones hasta llegar a 1 (para 6: 6→3→10→5→16→8→4→2→1, 8 pasos).\nLee N (1 ≤ N ≤ 300) y muestra el número entre 1 y N con la secuencia más larga y sus pasos: «numero pasos». Si hay empate, el menor.",
            "La seqüència de Collatz d'un nombre: si és parell es divideix entre 2; si és senar es multiplica per 3 i se suma 1; es repeteix fins arribar a 1. Els passos són les operacions fins arribar a 1 (per a 6: 6→3→10→5→16→8→4→2→1, 8 passos).\nLlegeix N (1 ≤ N ≤ 300) i mostra el nombre entre 1 i N amb la seqüència més llarga i els seus passos: «numero pasos». Si hi ha empat, el més petit.",
            "The Collatz sequence of a number: if even, divide by 2; if odd, multiply by 3 and add 1; repeat until reaching 1. Steps are the operations until 1 (for 6: 6→3→10→5→16→8→4→2→1, 8 steps).\nRead N (1 ≤ N ≤ 300) and print the number between 1 and N with the longest sequence and its steps: «numero pasos». On ties, the smallest.",
        ),
        objectives=[
            L(
                "Separar el problema en una función pasos(n).",
                "Separar el problema en una funció pasos(n).",
                "Split the problem into a function pasos(n).",
            ),
            L("Buscar el máximo con desempate.", "Cercar el màxim amb desempat.", "Find the maximum with a tie-break."),
            L(
                "Elegir un tipo que no se desborde (long long).",
                "Triar un tipus que no es desbordi (long long).",
                "Choose a type that won't overflow (long long).",
            ),
        ],
        concepts=["functions", "while", "max", "long long"],
        starter='#include <stdio.h>\n\nint main() {\n    int n;\n    scanf("%d", &n);\n    \n    return 0;\n}\n',
        solution='#include <stdio.h>\n\nint pasos(long long x) {\n    int p = 0;\n    while (x != 1) {\n        if (x % 2 == 0) {\n            x = x / 2;\n        } else {\n            x = 3 * x + 1;\n        }\n        p++;\n    }\n    return p;\n}\n\nint main() {\n    int n;\n    scanf("%d", &n);\n    int mejor = 1;\n    int maxPasos = 0;\n    for (int i = 1; i <= n; i++) {\n        int p = pasos(i);\n        if (p > maxPasos) {\n            maxPasos = p;\n            mejor = i;\n        }\n    }\n    printf("%d %d\\n", mejor, maxPasos);\n    return 0;\n}\n',
        inputs=["10", "6", "1", "100", "300"],
        requirements=[
            R(
                "func",
                "functions",
                L(
                    "Define una función para contar los pasos",
                    "Defineix una funció per comptar els passos",
                    "Defines a function to count the steps",
                ),
                min=1,
            ),
            R(
                "while",
                "uses",
                L("Usa un bucle while", "Fa servir un bucle while", "Uses a while loop"),
                node=["while", "dowhile"],
            ),
        ],
        hints=[
            L(
                "Escribe int pasos(long long x) con un while (x != 1) que aplique la regla y cuente.",
                "Escriu int pasos(long long x) amb un while (x != 1) que apliqui la regla i compti.",
                "Write int pasos(long long x) with a while (x != 1) applying the rule and counting.",
            ),
            L(
                "En main recorre i de 1 a N; guarda el mejor número y su número de pasos.",
                "A main recorre i de 1 a N; desa el millor nombre i el seu nombre de passos.",
                "In main loop i from 1 to N; keep the best number and its step count.",
            ),
            L(
                "Actualiza solo si p > maxPasos (estrictamente mayor): así, en un empate, se queda el menor.",
                "Actualitza només si p > maxPasos (estrictament més gran): així, en un empat, es queda el més petit.",
                "Update only when p > maxPasos (strictly greater): that way the smaller number wins ties.",
            ),
        ],
    ),
]
