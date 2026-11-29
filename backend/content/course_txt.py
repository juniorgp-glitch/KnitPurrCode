"""k-txt · Texto y cadenas en C: char arrays, strlen, character tests, palindromes, Caesar cipher."""

from backend.content.base import Exercise, L, R

COURSE = "k-txt"
HEAD = "#include <stdio.h>\n#include <string.h>\n#include <ctype.h>\n\n"
MAIN = "int main() {\n"

EXERCISES = [
    Exercise(
        slug="txt-saludo",
        course=COURSE,
        level=1,
        lang="c",
        minutes=8,
        title=L("Hola, tejedor/a", "Hola, teixidor/a", "Hello, knitter"),
        statement=L(
            "Lee un nombre (una sola palabra) y muestra «Hola, NOMBRE!».\nEjemplo: con Aina → Hola, Aina!",
            "Llegeix un nom (una sola paraula) i mostra «Hola, NOM!».\nExemple: amb Aina → Hola, Aina!",
            "Read a name (a single word) and print «Hola, NAME!».\nExample: with Aina → Hola, Aina!",
        ),
        objectives=[
            L("Guardar texto en un array de char.", "Desar text en un array de char.", "Store text in a char array."),
            L("Leer una palabra con %s.", "Llegir una paraula amb %s.", "Read a word with %s."),
        ],
        concepts=["string", "scanf"],
        starter=HEAD + MAIN + "    char nombre[30];\n    \n    return 0;\n}\n",
        solution=HEAD
        + MAIN
        + '    char nombre[30];\n    scanf("%s", nombre);\n    printf("Hola, %s!\\n", nombre);\n    return 0;\n}\n',
        inputs=["Aina", "Pol", "Marta", "X"],
        requirements=[R("scanf", "uses", L("Lee con scanf", "Llegeix amb scanf", "Reads with scanf"), node="scanf")],
        hints=[
            L(
                "Un texto se guarda en un array de char: char nombre[30];",
                "Un text es desa en un array de char: char nombre[30];",
                "Text is stored in a char array: char nombre[30];",
            ),
            L(
                "Con %s, scanf no necesita &: el nombre del array ya es su dirección.",
                "Amb %s, scanf no necessita &: el nom de l'array ja és la seva adreça.",
                "With %s, scanf doesn't need &: the array name already is its address.",
            ),
            L(
                'printf("Hola, %s!\\n", nombre); — fíjate en la coma y la exclamación.',
                "printf(\"Hola, %s!\\n\", nombre); — fixa't en la coma i l'exclamació.",
                'printf("Hola, %s!\\n", nombre); — mind the comma and the exclamation mark.',
            ),
        ],
    ),
    Exercise(
        slug="txt-longitud",
        course=COURSE,
        level=2,
        lang="c",
        minutes=10,
        title=L("¿Cuánto mide la palabra?", "Quant fa la paraula?", "How long is the word?"),
        statement=L(
            "Lee una palabra y muestra «PALABRA tiene N letras». Si tiene una sola letra, «PALABRA tiene 1 letra».",
            "Llegeix una paraula i mostra «PALABRA tiene N letras». Si només té una lletra, «PALABRA tiene 1 letra».",
            "Read a word and print «WORD tiene N letras». With a single letter, «WORD tiene 1 letra».",
        ),
        objectives=[
            L("Usar strlen de <string.h>.", "Fer servir strlen de <string.h>.", "Use strlen from <string.h>."),
            L(
                "Elegir singular o plural con if.",
                "Triar singular o plural amb if.",
                "Pick singular or plural with if.",
            ),
        ],
        concepts=["string", "strlen", "if"],
        starter=HEAD + MAIN + '    char palabra[50];\n    scanf("%s", palabra);\n    \n    return 0;\n}\n',
        solution=HEAD
        + MAIN
        + '    char palabra[50];\n    scanf("%s", palabra);\n    int n = strlen(palabra);\n    if (n == 1) {\n        printf("%s tiene 1 letra\\n", palabra);\n    } else {\n        printf("%s tiene %d letras\\n", palabra, n);\n    }\n    return 0;\n}\n',
        inputs=["ovillo", "a", "programar", "gato"],
        requirements=[R("strlen", "calls", L("Usa strlen", "Fa servir strlen", "Uses strlen"), name="strlen")],
        hints=[
            L(
                "strlen(palabra) devuelve cuántos caracteres tiene el texto.",
                "strlen(palabra) retorna quants caràcters té el text.",
                "strlen(palabra) returns how many characters the text has.",
            ),
            L(
                "Guarda el resultado en un int y compáralo con 1.",
                "Desa el resultat en un int i compara'l amb 1.",
                "Store the result in an int and compare it with 1.",
            ),
            L(
                "Ojo con la palabra: «letra» sin s cuando es 1.",
                "Compte amb la paraula: «letra» sense s quan és 1.",
                "Careful: «letra» without s when it is 1.",
            ),
        ],
    ),
    Exercise(
        slug="txt-vocales",
        course=COURSE,
        level=3,
        lang="c",
        minutes=15,
        title=L("Cazador de vocales", "Caçador de vocals", "Vowel hunter"),
        statement=L(
            "Lee una palabra (mayúsculas o minúsculas, sin acentos) y muestra cuántas vocales tiene: «Vocales: N».",
            "Llegeix una paraula (majúscules o minúscules, sense accents) i mostra quantes vocals té: «Vocales: N».",
            "Read a word (upper or lower case, no accents) and print how many vowels it has: «Vocales: N».",
        ),
        objectives=[
            L(
                "Recorrer un texto carácter a carácter.",
                "Recórrer un text caràcter a caràcter.",
                "Walk through a text character by character.",
            ),
            L(
                "Usar tolower para no repetir comparaciones.",
                "Fer servir tolower per no repetir comparacions.",
                "Use tolower to avoid repeated comparisons.",
            ),
        ],
        concepts=["string", "loop", "char"],
        starter=HEAD + MAIN + '    char p[60];\n    scanf("%s", p);\n    int vocales = 0;\n    \n    return 0;\n}\n',
        solution=HEAD
        + MAIN
        + "    char p[60];\n    scanf(\"%s\", p);\n    int vocales = 0;\n    for (int i = 0; i < strlen(p); i++) {\n        char c = tolower(p[i]);\n        if (c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u') {\n            vocales++;\n        }\n    }\n    printf(\"Vocales: %d\\n\", vocales);\n    return 0;\n}\n",
        inputs=["murcielago", "CODIGO", "rhythm", "AeIoU"],
        requirements=[R("loop", "loop", L("Usa un bucle", "Fa servir un bucle", "Uses a loop"))],
        hints=[
            L(
                "Recorre la palabra con for (int i = 0; i < strlen(p); i++).",
                "Recorre la paraula amb for (int i = 0; i < strlen(p); i++).",
                "Walk the word with for (int i = 0; i < strlen(p); i++).",
            ),
            L(
                "tolower(p[i]) convierte 'A' en 'a': así solo comparas minúsculas.",
                "tolower(p[i]) converteix 'A' en 'a': així només compares minúscules.",
                "tolower(p[i]) turns 'A' into 'a': then you only compare lower case.",
            ),
            L(
                "Une las cinco comparaciones con ||.",
                "Uneix les cinc comparacions amb ||.",
                "Join the five comparisons with ||.",
            ),
        ],
    ),
    Exercise(
        slug="txt-mayus",
        course=COURSE,
        level=4,
        lang="c",
        minutes=18,
        title=L("¡A GRITOS!", "A CRITS!", "SHOUTING!"),
        statement=L(
            "Lee una palabra y muéstrala en mayúsculas. Después muestra cuántas letras ya estaban en mayúscula: «Ya eran mayúsculas: N».",
            "Llegeix una paraula i mostra-la en majúscules. Després mostra quantes lletres ja eren majúscules: «Ya eran mayúsculas: N».",
            "Read a word and print it in upper case. Then print how many letters were already upper case: «Ya eran mayúsculas: N».",
        ),
        objectives=[
            L("Modificar un array de char.", "Modificar un array de char.", "Modify a char array."),
            L("Usar isupper y toupper.", "Fer servir isupper i toupper.", "Use isupper and toupper."),
        ],
        concepts=["string", "ctype"],
        starter=HEAD + MAIN + '    char p[60];\n    scanf("%s", p);\n    \n    return 0;\n}\n',
        solution=HEAD
        + MAIN
        + '    char p[60];\n    scanf("%s", p);\n    int ya = 0;\n    for (int i = 0; i < strlen(p); i++) {\n        if (isupper(p[i])) {\n            ya++;\n        }\n        p[i] = toupper(p[i]);\n    }\n    printf("%s\\n", p);\n    printf("Ya eran mayúsculas: %d\\n", ya);\n    return 0;\n}\n',
        inputs=["MichiCode", "hola", "ABC", "KnitPurr2026"],
        requirements=[R("toupper", "calls", L("Usa toupper", "Fa servir toupper", "Uses toupper"), name="toupper")],
        hints=[
            L(
                "Cuenta primero con isupper(p[i]) y luego cambia la letra.",
                "Compta primer amb isupper(p[i]) i després canvia la lletra.",
                "Count first with isupper(p[i]) and then change the letter.",
            ),
            L(
                "p[i] = toupper(p[i]); modifica la palabra en su sitio.",
                "p[i] = toupper(p[i]); modifica la paraula al seu lloc.",
                "p[i] = toupper(p[i]); changes the word in place.",
            ),
            L(
                "Los dígitos no cambian con toupper: no hace falta tratarlos aparte.",
                "Els dígits no canvien amb toupper: no cal tractar-los a part.",
                "Digits don't change with toupper: no special case needed.",
            ),
        ],
    ),
    Exercise(
        slug="txt-palindromo",
        course=COURSE,
        level=5,
        lang="c",
        minutes=22,
        title=L("Reconocer palíndromos", "Reconèixer palíndroms", "Spot palindromes"),
        statement=L(
            "Lee una palabra y muestra «Es palindromo» si se lee igual al revés (sin distinguir mayúsculas) o «No es palindromo».\nEjemplo: Ana → Es palindromo",
            "Llegeix una paraula i mostra «Es palindromo» si es llegeix igual al revés (sense distingir majúscules) o «No es palindromo».\nExemple: Ana → Es palindromo",
            "Read a word and print «Es palindromo» if it reads the same backwards (ignoring case) or «No es palindromo».\nExample: Ana → Es palindromo",
        ),
        objectives=[
            L(
                "Comparar dos posiciones que se acercan.",
                "Comparar dues posicions que s'apropen.",
                "Compare two positions moving towards each other.",
            ),
            L(
                "Salir antes con una variable bandera.",
                "Sortir abans amb una variable bandera.",
                "Stop early with a flag variable.",
            ),
        ],
        concepts=["string", "loop", "flag"],
        starter=HEAD + MAIN + '    char p[60];\n    scanf("%s", p);\n    \n    return 0;\n}\n',
        solution=HEAD
        + MAIN
        + '    char p[60];\n    scanf("%s", p);\n    int n = strlen(p);\n    int ok = 1;\n    for (int i = 0; i < n / 2; i++) {\n        if (tolower(p[i]) != tolower(p[n - 1 - i])) {\n            ok = 0;\n        }\n    }\n    if (ok) {\n        printf("Es palindromo\\n");\n    } else {\n        printf("No es palindromo\\n");\n    }\n    return 0;\n}\n',
        inputs=["Ana", "reconocer", "gato", "X", "Abba"],
        requirements=[R("loop", "loop", L("Usa un bucle", "Fa servir un bucle", "Uses a loop"))],
        hints=[
            L(
                "Compara la primera letra con la última, la segunda con la penúltima…",
                "Compara la primera lletra amb l'última, la segona amb la penúltima…",
                "Compare the first letter with the last, the second with the one before last…",
            ),
            L(
                "La pareja de p[i] es p[n - 1 - i]; basta con llegar a la mitad.",
                "La parella de p[i] és p[n - 1 - i]; n'hi ha prou amb arribar a la meitat.",
                "The partner of p[i] is p[n - 1 - i]; going to the middle is enough.",
            ),
            L(
                "Empieza con ok = 1 y ponlo a 0 en cuanto una pareja no coincida.",
                "Comença amb ok = 1 i posa'l a 0 quan una parella no coincideixi.",
                "Start with ok = 1 and set it to 0 as soon as a pair doesn't match.",
            ),
        ],
    ),
    Exercise(
        slug="txt-cesar",
        course=COURSE,
        level=6,
        lang="c",
        minutes=30,
        title=L("El cifrado del gato César", "El xifratge del gat Cèsar", "Caesar the cat's cipher"),
        statement=L(
            "Lee un desplazamiento k (0 a 25) y una palabra en minúsculas. Cifra cada letra moviéndola k posiciones en el alfabeto (después de la z vuelve a la a) y muestra la palabra cifrada.\nEjemplo: 3 gato → jdwr\nUsa una función char cifrar(char c, int k).",
            "Llegeix un desplaçament k (0 a 25) i una paraula en minúscules. Xifra cada lletra movent-la k posicions a l'alfabet (després de la z torna a la a) i mostra la paraula xifrada.\nExemple: 3 gato → jdwr\nFes servir una funció char cifrar(char c, int k).",
            "Read a shift k (0 to 25) and a lower-case word. Encrypt each letter by moving it k places in the alphabet (after z comes a again) and print the encrypted word.\nExample: 3 gato → jdwr\nUse a function char cifrar(char c, int k).",
        ),
        objectives=[
            L(
                "Tratar los caracteres como números.",
                "Tractar els caràcters com a números.",
                "Treat characters as numbers.",
            ),
            L("Dar la vuelta con el resto %.", "Donar la volta amb el residu %.", "Wrap around with the remainder %."),
            L("Escribir una función propia.", "Escriure una funció pròpia.", "Write a function of your own."),
        ],
        concepts=["char", "modulo", "function"],
        starter=HEAD
        + "char cifrar(char c, int k) {\n    \n}\n\n"
        + MAIN
        + '    int k;\n    char p[60];\n    scanf("%d %s", &k, p);\n    \n    return 0;\n}\n',
        solution=HEAD
        + "char cifrar(char c, int k) {\n    return 'a' + (c - 'a' + k) % 26;\n}\n\n"
        + MAIN
        + '    int k;\n    char p[60];\n    scanf("%d %s", &k, p);\n    for (int i = 0; i < strlen(p); i++) {\n        p[i] = cifrar(p[i], k);\n    }\n    printf("%s\\n", p);\n    return 0;\n}\n',
        inputs=["3 gato", "1 zorro", "0 ovillo", "25 abc", "13 michicode"],
        requirements=[
            R(
                "func",
                "function",
                L("Define la función cifrar", "Defineix la funció cifrar", "Defines the cifrar function"),
                name="cifrar",
                params=2,
            ),
            R("mod", "operator", L("Usa el operador %", "Fa servir l'operador %", "Uses the % operator"), op="%"),
        ],
        hints=[
            L(
                "c - 'a' convierte la letra en un número de 0 (a) a 25 (z).",
                "c - 'a' converteix la lletra en un número de 0 (a) a 25 (z).",
                "c - 'a' turns the letter into a number from 0 (a) to 25 (z).",
            ),
            L(
                "Súmale k y quédate con el resto de dividir entre 26 para dar la vuelta.",
                "Suma-hi k i queda't amb el residu de dividir entre 26 per donar la volta.",
                "Add k and keep the remainder of dividing by 26 to wrap around.",
            ),
            L(
                "Vuelve a letra sumando 'a': return 'a' + (c - 'a' + k) % 26;",
                "Torna a lletra sumant 'a': return 'a' + (c - 'a' + k) % 26;",
                "Back to a letter by adding 'a': return 'a' + (c - 'a' + k) % 26;",
            ),
        ],
        visible=2,
    ),
]
