"""k-fun · Funciones y recursividad en C++: own functions, bool results, recursion, Hanoi."""

from backend.content.base import Exercise, L, R

COURSE = "k-fun"
HEAD = "#include <iostream>\nusing namespace std;\n\n"

EXERCISES = [
    Exercise(
        slug="fun-doble",
        course=COURSE,
        level=1,
        lang="cpp",
        minutes=8,
        title=L("La función que duplica", "La funció que duplica", "The doubling function"),
        statement=L(
            "Escribe la función int doble(int x) que devuelva el doble de x. En main, lee un entero y muestra «El doble es N».",
            "Escriu la funció int doble(int x) que retorni el doble de x. Al main, llegeix un enter i mostra «El doble es N».",
            "Write the function int doble(int x) that returns twice x. In main, read an integer and print «El doble es N».",
        ),
        objectives=[
            L(
                "Definir una función con parámetro.",
                "Definir una funció amb paràmetre.",
                "Define a function with a parameter.",
            ),
            L(
                "Usar return para devolver el resultado.",
                "Fer servir return per retornar el resultat.",
                "Use return to give back the result.",
            ),
        ],
        concepts=["function", "return"],
        starter=HEAD
        + "int doble(int x) {\n    \n}\n\nint main() {\n    int n;\n    cin >> n;\n    \n    return 0;\n}\n",
        solution=HEAD
        + 'int doble(int x) {\n    return x * 2;\n}\n\nint main() {\n    int n;\n    cin >> n;\n    cout << "El doble es " << doble(n) << endl;\n    return 0;\n}\n',
        inputs=["21", "0", "-7", "1000"],
        requirements=[
            R(
                "func",
                "function",
                L("Define la función doble", "Defineix la funció doble", "Defines the doble function"),
                name="doble",
                params=1,
            )
        ],
        hints=[
            L(
                "Dentro de la función: return x * 2;",
                "Dins de la funció: return x * 2;",
                "Inside the function: return x * 2;",
            ),
            L(
                "En main, llama a la función: doble(n).",
                "Al main, crida la funció: doble(n).",
                "In main, call the function: doble(n).",
            ),
            L(
                "Puedes poner la llamada directamente dentro del cout.",
                "Pots posar la crida directament dins del cout.",
                "You can put the call straight inside the cout.",
            ),
        ],
    ),
    Exercise(
        slug="fun-maximo3",
        course=COURSE,
        level=2,
        lang="cpp",
        minutes=12,
        title=L("El mayor de tres", "El més gran de tres", "The largest of three"),
        statement=L(
            "Escribe int mayor(int a, int b, int c) que devuelva el mayor de los tres. Lee tres enteros y muestra «Mayor: N».",
            "Escriu int mayor(int a, int b, int c) que retorni el més gran dels tres. Llegeix tres enters i mostra «Mayor: N».",
            "Write int mayor(int a, int b, int c) that returns the largest of the three. Read three integers and print «Mayor: N».",
        ),
        objectives=[
            L(
                "Funciones con varios parámetros.",
                "Funcions amb diversos paràmetres.",
                "Functions with several parameters.",
            ),
            L("Comparar con if o con max.", "Comparar amb if o amb max.", "Compare with if or with max."),
        ],
        concepts=["function", "if"],
        starter=HEAD
        + "int mayor(int a, int b, int c) {\n    \n}\n\nint main() {\n    int a, b, c;\n    cin >> a >> b >> c;\n    \n    return 0;\n}\n",
        solution=HEAD
        + 'int mayor(int a, int b, int c) {\n    int m = a;\n    if (b > m) {\n        m = b;\n    }\n    if (c > m) {\n        m = c;\n    }\n    return m;\n}\n\nint main() {\n    int a, b, c;\n    cin >> a >> b >> c;\n    cout << "Mayor: " << mayor(a, b, c) << endl;\n    return 0;\n}\n',
        inputs=["3 9 4", "-1 -5 -2", "7 7 7", "0 10 10"],
        requirements=[
            R(
                "func",
                "function",
                L("Define la función mayor", "Defineix la funció mayor", "Defines the mayor function"),
                name="mayor",
                params=3,
            )
        ],
        hints=[
            L(
                "Supón que el mayor es a y compáralo con b y con c.",
                "Suposa que el més gran és a i compara'l amb b i amb c.",
                "Assume the largest is a and compare it with b and c.",
            ),
            L(
                "Con dos if seguidos (no else if) cubres todos los casos.",
                "Amb dos if seguits (no else if) cobreixes tots els casos.",
                "Two separate ifs (not else if) cover every case.",
            ),
            L("También vale max(a, max(b, c)).", "També val max(a, max(b, c)).", "max(a, max(b, c)) works too."),
        ],
    ),
    Exercise(
        slug="fun-primo",
        course=COURSE,
        level=3,
        lang="cpp",
        minutes=16,
        title=L("¿Es primo?", "És primer?", "Is it prime?"),
        statement=L(
            "Escribe bool esPrimo(int n). Lee un entero n (≥ 0) y muestra «N es primo» o «N no es primo». Recuerda: 0 y 1 no son primos.",
            "Escriu bool esPrimo(int n). Llegeix un enter n (≥ 0) i mostra «N es primo» o «N no es primo». Recorda: 0 i 1 no són primers.",
            "Write bool esPrimo(int n). Read an integer n (≥ 0) and print «N es primo» or «N no es primo». Remember: 0 and 1 are not prime.",
        ),
        objectives=[
            L(
                "Devolver true / false desde una función.",
                "Retornar true / false des d'una funció.",
                "Return true / false from a function.",
            ),
            L(
                "Salir de la función en cuanto se sabe la respuesta.",
                "Sortir de la funció quan ja se sap la resposta.",
                "Leave the function as soon as the answer is known.",
            ),
        ],
        concepts=["function", "bool", "loop"],
        starter=HEAD
        + "bool esPrimo(int n) {\n    \n}\n\nint main() {\n    int n;\n    cin >> n;\n    \n    return 0;\n}\n",
        solution=HEAD
        + 'bool esPrimo(int n) {\n    if (n < 2) {\n        return false;\n    }\n    for (int d = 2; d * d <= n; d++) {\n        if (n % d == 0) {\n            return false;\n        }\n    }\n    return true;\n}\n\nint main() {\n    int n;\n    cin >> n;\n    if (esPrimo(n)) {\n        cout << n << " es primo" << endl;\n    } else {\n        cout << n << " no es primo" << endl;\n    }\n    return 0;\n}\n',
        inputs=["7", "1", "12", "97", "0", "49"],
        requirements=[
            R(
                "func",
                "function",
                L("Define esPrimo", "Defineix esPrimo", "Defines esPrimo"),
                name="esPrimo",
                params=1,
                ret="bool",
            )
        ],
        hints=[
            L(
                "Si n < 2, devuelve false enseguida.",
                "Si n < 2, retorna false de seguida.",
                "If n < 2, return false straight away.",
            ),
            L(
                "Prueba divisores d desde 2: si n % d == 0, no es primo.",
                "Prova divisors d des de 2: si n % d == 0, no és primer.",
                "Try divisors d from 2: if n % d == 0, it isn't prime.",
            ),
            L(
                "Basta con probar mientras d * d <= n.",
                "N'hi ha prou provant mentre d * d <= n.",
                "It's enough to test while d * d <= n.",
            ),
        ],
    ),
    Exercise(
        slug="fun-factorial",
        course=COURSE,
        level=4,
        lang="cpp",
        minutes=18,
        title=L("Factorial recursivo", "Factorial recursiu", "Recursive factorial"),
        statement=L(
            "Escribe long long factorial(int n) de forma recursiva (la función se llama a sí misma). Lee n (0 a 20) y muestra «N! = R».",
            "Escriu long long factorial(int n) de manera recursiva (la funció es crida a si mateixa). Llegeix n (0 a 20) i mostra «N! = R».",
            "Write long long factorial(int n) recursively (the function calls itself). Read n (0 to 20) and print «N! = R».",
        ),
        objectives=[
            L(
                "Pensar en un caso base y un caso recursivo.",
                "Pensar en un cas base i un cas recursiu.",
                "Think of a base case and a recursive case.",
            ),
            L(
                "Usar long long para números grandes.",
                "Fer servir long long per a números grans.",
                "Use long long for big numbers.",
            ),
        ],
        concepts=["recursion", "long long"],
        starter=HEAD
        + "long long factorial(int n) {\n    \n}\n\nint main() {\n    int n;\n    cin >> n;\n    \n    return 0;\n}\n",
        solution=HEAD
        + 'long long factorial(int n) {\n    if (n <= 1) {\n        return 1;\n    }\n    return n * factorial(n - 1);\n}\n\nint main() {\n    int n;\n    cin >> n;\n    cout << n << "! = " << factorial(n) << endl;\n    return 0;\n}\n',
        inputs=["5", "0", "1", "10", "20"],
        requirements=[R("rec", "recursion", L("Es recursiva", "És recursiva", "Is recursive"))],
        hints=[
            L("Caso base: 0! y 1! valen 1.", "Cas base: 0! i 1! valen 1.", "Base case: 0! and 1! are 1."),
            L(
                "Caso recursivo: n! = n · (n − 1)!",
                "Cas recursiu: n! = n · (n − 1)!",
                "Recursive case: n! = n · (n − 1)!",
            ),
            L(
                "return n * factorial(n - 1); — y el tipo long long aguanta hasta 20!.",
                "return n * factorial(n - 1); — i el tipus long long aguanta fins a 20!.",
                "return n * factorial(n - 1); — and long long holds up to 20!.",
            ),
        ],
    ),
    Exercise(
        slug="fun-fibonacci",
        course=COURSE,
        level=5,
        lang="cpp",
        minutes=22,
        title=L("La espiral de Fibonacci", "L'espiral de Fibonacci", "The Fibonacci spiral"),
        statement=L(
            "Escribe long long fib(int k) que devuelva el término k de Fibonacci (fib(0) = 0, fib(1) = 1). Lee n (1 a 40) y muestra los n primeros términos separados por espacios. Hazlo sin recursividad: con 40 términos sería demasiado lento.",
            "Escriu long long fib(int k) que retorni el terme k de Fibonacci (fib(0) = 0, fib(1) = 1). Llegeix n (1 a 40) i mostra els n primers termes separats per espais. Fes-ho sense recursivitat: amb 40 termes seria massa lent.",
            "Write long long fib(int k) returning the k-th Fibonacci term (fib(0) = 0, fib(1) = 1). Read n (1 to 40) and print the first n terms separated by spaces. Do it without recursion: with 40 terms it would be too slow.",
        ),
        objectives=[
            L(
                "Calcular con dos variables que avanzan.",
                "Calcular amb dues variables que avancen.",
                "Compute with two moving variables.",
            ),
            L(
                "Saber cuándo la recursividad no conviene.",
                "Saber quan la recursivitat no convé.",
                "Know when recursion is a bad idea.",
            ),
        ],
        concepts=["function", "loop"],
        starter=HEAD
        + "long long fib(int k) {\n    \n}\n\nint main() {\n    int n;\n    cin >> n;\n    \n    return 0;\n}\n",
        solution=HEAD
        + 'long long fib(int k) {\n    long long a = 0, b = 1;\n    for (int i = 0; i < k; i++) {\n        long long c = a + b;\n        a = b;\n        b = c;\n    }\n    return a;\n}\n\nint main() {\n    int n;\n    cin >> n;\n    for (int i = 0; i < n; i++) {\n        if (i > 0) {\n            cout << " ";\n        }\n        cout << fib(i);\n    }\n    cout << endl;\n    return 0;\n}\n',
        inputs=["10", "1", "2", "40"],
        requirements=[
            R(
                "func",
                "function",
                L("Define la función fib", "Defineix la funció fib", "Defines the fib function"),
                name="fib",
                params=1,
            )
        ],
        hints=[
            L(
                "Cada término es la suma de los dos anteriores.",
                "Cada terme és la suma dels dos anteriors.",
                "Each term is the sum of the previous two.",
            ),
            L(
                "Con a = 0 y b = 1, en cada vuelta: c = a + b; a = b; b = c;",
                "Amb a = 0 i b = 1, a cada volta: c = a + b; a = b; b = c;",
                "With a = 0 and b = 1, on each turn: c = a + b; a = b; b = c;",
            ),
            L(
                "Después de k vueltas, a vale fib(k).",
                "Després de k voltes, a val fib(k).",
                "After k turns, a is fib(k).",
            ),
        ],
    ),
    Exercise(
        slug="fun-hanoi",
        course=COURSE,
        level=6,
        lang="cpp",
        minutes=30,
        title=L("Las torres de Hanói del gato", "Les torres de Hanoi del gat", "The cat's towers of Hanoi"),
        statement=L(
            "Mueve n ovillos (1 a 6) de la torre A a la C usando B, sin poner nunca uno grande sobre uno pequeño. Escribe una función recursiva void hanoi(int n, char origen, char destino, char aux) que muestre cada movimiento: «Mueve ovillo D de X a Y». Al final muestra «Movimientos: M».",
            "Mou n cabdells (1 a 6) de la torre A a la C fent servir B, sense posar mai un de gran sobre un de petit. Escriu una funció recursiva void hanoi(int n, char origen, char destino, char aux) que mostri cada moviment: «Mueve ovillo D de X a Y». Al final mostra «Movimientos: M».",
            "Move n yarn balls (1 to 6) from tower A to C using B, never putting a big one on a small one. Write a recursive function void hanoi(int n, char origen, char destino, char aux) that prints every move: «Mueve ovillo D de X a Y». At the end print «Movimientos: M».",
        ),
        objectives=[
            L(
                "Resolver un problema grande con copias más pequeñas de sí mismo.",
                "Resoldre un problema gran amb còpies més petites de si mateix.",
                "Solve a big problem with smaller copies of itself.",
            ),
            L(
                "Funciones void con varios parámetros.",
                "Funcions void amb diversos paràmetres.",
                "void functions with several parameters.",
            ),
        ],
        concepts=["recursion", "function"],
        starter=HEAD
        + "int movimientos = 0;\n\nvoid hanoi(int n, char origen, char destino, char aux) {\n    \n}\n\nint main() {\n    int n;\n    cin >> n;\n    \n    return 0;\n}\n",
        solution=HEAD
        + 'int movimientos = 0;\n\nvoid hanoi(int n, char origen, char destino, char aux) {\n    if (n == 0) {\n        return;\n    }\n    hanoi(n - 1, origen, aux, destino);\n    cout << "Mueve ovillo " << n << " de " << origen << " a " << destino << endl;\n    movimientos++;\n    hanoi(n - 1, aux, destino, origen);\n}\n\nint main() {\n    int n;\n    cin >> n;\n    hanoi(n, \'A\', \'C\', \'B\');\n    cout << "Movimientos: " << movimientos << endl;\n    return 0;\n}\n',
        inputs=["1", "2", "3", "5"],
        requirements=[
            R("rec", "recursion", L("Es recursiva", "És recursiva", "Is recursive")),
            R(
                "func",
                "function",
                L(
                    "Define hanoi con 4 parámetros",
                    "Defineix hanoi amb 4 paràmetres",
                    "Defines hanoi with 4 parameters",
                ),
                name="hanoi",
                params=4,
            ),
        ],
        hints=[
            L(
                "Para mover n ovillos: mueve n − 1 a la torre auxiliar, mueve el grande, y vuelve a poner los n − 1 encima.",
                "Per moure n cabdells: mou-ne n − 1 a la torre auxiliar, mou el gran i torna a posar els n − 1 a sobre.",
                "To move n balls: move n − 1 to the helper tower, move the big one, then put the n − 1 back on top.",
            ),
            L(
                "Caso base: con n == 0 no hay nada que hacer (return;).",
                "Cas base: amb n == 0 no hi ha res a fer (return;).",
                "Base case: with n == 0 there is nothing to do (return;).",
            ),
            L(
                "hanoi(n - 1, origen, aux, destino); cout << …; hanoi(n - 1, aux, destino, origen);",
                "hanoi(n - 1, origen, aux, destino); cout << …; hanoi(n - 1, aux, destino, origen);",
                "hanoi(n - 1, origen, aux, destino); cout << …; hanoi(n - 1, aux, destino, origen);",
            ),
        ],
    ),
]
