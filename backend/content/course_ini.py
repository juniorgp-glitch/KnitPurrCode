"""k-ini · Iniciación a C++: variables, cin/cout, strings, getline, vectors."""

from backend.content.base import Exercise, L, R

COURSE = "k-ini"

EXERCISES = [
    Exercise(
        slug="ini-tarjeta",
        course=COURSE,
        level=1,
        lang="cpp",
        minutes=8,
        title=L("Tu tarjeta de presentación", "La teva targeta de presentació", "Your name card"),
        statement=L(
            "Lee un nombre (una palabra) y una edad (entero) y muestra:\nNombre: NOMBRE\nEdad: EDAD\nEl año que viene tendrás EDAD+1 años",
            "Llegeix un nom (una paraula) i una edat (enter) i mostra:\nNombre: NOMBRE\nEdad: EDAD\nEl año que viene tendrás EDAD+1 años",
            "Read a name (one word) and an age (integer) and print:\nNombre: NOMBRE\nEdad: EDAD\nEl año que viene tendrás EDAD+1 años",
        ),
        objectives=[
            L(
                "Leer dos datos de tipos distintos con cin.",
                "Llegir dues dades de tipus diferents amb cin.",
                "Read two values of different types with cin.",
            ),
            L("Calcular dentro de cout.", "Calcular dins de cout.", "Compute inside cout."),
        ],
        concepts=["cin", "cout", "string", "int"],
        starter="#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    string nombre;\n    int edad;\n    \n    return 0;\n}\n",
        solution='#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    string nombre;\n    int edad;\n    cin >> nombre >> edad;\n    cout << "Nombre: " << nombre << endl;\n    cout << "Edad: " << edad << endl;\n    cout << "El año que viene tendrás " << edad + 1 << " años" << endl;\n    return 0;\n}\n',
        inputs=["Hugo 12", "Lucía 15", "Ona 9"],
        requirements=[R("cin", "uses", L("Lee con cin", "Llegeix amb cin", "Reads with cin"), node="cin")],
        hints=[
            L(
                "cin >> nombre >> edad; lee las dos cosas seguidas.",
                "cin >> nombre >> edad; llegeix les dues coses seguides.",
                "cin >> nombre >> edad; reads both values in a row.",
            ),
            L(
                "Cada línea es un cout terminado en endl.",
                "Cada línia és un cout acabat amb endl.",
                "Each line is a cout ending in endl.",
            ),
            L(
                "En la última línea puedes escribir edad + 1 directamente entre dos <<.",
                "A l'última línia pots escriure edad + 1 directament entre dos <<.",
                "On the last line you can write edad + 1 directly between two <<.",
            ),
        ],
    ),
    Exercise(
        slug="ini-merienda",
        course=COURSE,
        level=2,
        lang="cpp",
        minutes=12,
        title=L("La cuenta de la merienda", "El compte del berenar", "The snack bill"),
        statement=L(
            "Lee el precio de un bocadillo (con decimales) y cuántos se compran. Muestra «Total: X €» con dos decimales. Si el total supera 10 €, aplica un 10 % de descuento: muestra antes «Descuento aplicado» y el total ya rebajado.",
            "Llegeix el preu d'un entrepà (amb decimals) i quants se'n compren. Mostra «Total: X €» amb dos decimals. Si el total supera 10 €, aplica un 10 % de descompte: mostra abans «Descuento aplicado» i el total ja rebaixat.",
            "Read the price of a sandwich (with decimals) and how many are bought. Print «Total: X €» with two decimals. If the total exceeds €10, apply a 10% discount: first print «Descuento aplicado» and then the discounted total.",
        ),
        objectives=[
            L(
                "Operar con double e int a la vez.",
                "Operar amb double i int alhora.",
                "Compute with double and int together.",
            ),
            L("Aplicar un porcentaje.", "Aplicar un percentatge.", "Apply a percentage."),
            L(
                "Mostrar dos decimales con fixed y setprecision.",
                "Mostrar dos decimals amb fixed i setprecision.",
                "Print two decimals with fixed and setprecision.",
            ),
        ],
        concepts=["double", "if", "iomanip"],
        starter="#include <iostream>\n#include <iomanip>\nusing namespace std;\n\nint main() {\n    double precio;\n    int cantidad;\n    \n    return 0;\n}\n",
        solution='#include <iostream>\n#include <iomanip>\nusing namespace std;\n\nint main() {\n    double precio;\n    int cantidad;\n    cin >> precio >> cantidad;\n    double total = precio * cantidad;\n    if (total > 10) {\n        cout << "Descuento aplicado" << endl;\n        total = total * 0.9;\n    }\n    cout << fixed << setprecision(2) << "Total: " << total << " €" << endl;\n    return 0;\n}\n',
        inputs=["2.5 3", "3.40 4", "10 1", "1.99 12"],
        requirements=[
            R(
                "if",
                "uses",
                L("Usa un if para el descuento", "Fa servir un if per al descompte", "Uses an if for the discount"),
                node="if",
            )
        ],
        hints=[
            L(
                "total = precio * cantidad; da un double aunque cantidad sea int.",
                "total = precio * cantidad; dona un double encara que cantidad sigui int.",
                "total = precio * cantidad; is a double even though cantidad is an int.",
            ),
            L(
                "Quitar un 10 % es multiplicar por 0.9.",
                "Treure un 10 % és multiplicar per 0.9.",
                "Removing 10% means multiplying by 0.9.",
            ),
            L(
                "«Supera 10» es total > 10: con exactamente 10 € no hay descuento.",
                "«Supera 10» és total > 10: amb exactament 10 € no hi ha descompte.",
                "“Exceeds 10” is total > 10: exactly €10 gets no discount.",
            ),
        ],
    ),
    Exercise(
        slug="ini-vocales",
        course=COURSE,
        level=3,
        lang="cpp",
        minutes=18,
        title=L("Contador de vocales", "Comptador de vocals", "Vowel counter"),
        statement=L(
            "Lee una línea de texto completa (puede tener espacios) y muestra:\nVocales: V\nConsonantes: C\nSolo cuentan letras sin tilde (a–z, A–Z); las vocales son a, e, i, o, u.",
            "Llegeix una línia de text completa (pot tenir espais) i mostra:\nVocales: V\nConsonantes: C\nNomés compten lletres sense accent (a–z, A–Z); les vocals són a, e, i, o, u.",
            "Read a whole line of text (it may contain spaces) and print:\nVocales: V\nConsonantes: C\nOnly unaccented letters count (a–z, A–Z); the vowels are a, e, i, o, u.",
        ),
        objectives=[
            L(
                "Leer una línea entera con getline.",
                "Llegir una línia sencera amb getline.",
                "Read a whole line with getline.",
            ),
            L(
                "Clasificar caracteres con isalpha y tolower.",
                "Classificar caràcters amb isalpha i tolower.",
                "Classify characters with isalpha and tolower.",
            ),
        ],
        concepts=["getline", "string", "char", "cctype"],
        starter="#include <iostream>\n#include <string>\n#include <cctype>\nusing namespace std;\n\nint main() {\n    string texto;\n    \n    return 0;\n}\n",
        solution="#include <iostream>\n#include <string>\n#include <cctype>\nusing namespace std;\n\nint main() {\n    string texto;\n    getline(cin, texto);\n    int vocales = 0, consonantes = 0;\n    for (char c : texto) {\n        if (isalpha(c)) {\n            char m = tolower(c);\n            if (m == 'a' || m == 'e' || m == 'i' || m == 'o' || m == 'u') {\n                vocales++;\n            } else {\n                consonantes++;\n            }\n        }\n    }\n    cout << \"Vocales: \" << vocales << endl;\n    cout << \"Consonantes: \" << consonantes << endl;\n    return 0;\n}\n",
        inputs=["Hola MichiCode", "Programar es tejer ideas", "1234 !!", "AEIOU bcdfg"],
        requirements=[
            R(
                "getline",
                "calls",
                L("Lee la línea con getline", "Llegeix la línia amb getline", "Reads the line with getline"),
                name="getline",
            )
        ],
        hints=[
            L(
                "cin >> solo lee una palabra. Para la línea entera: getline(cin, texto);",
                "cin >> només llegeix una paraula. Per a la línia sencera: getline(cin, texto);",
                "cin >> only reads one word. For the whole line: getline(cin, texto);",
            ),
            L(
                "Recorre el texto con for (char c : texto) y salta lo que no sea letra con isalpha(c).",
                "Recorre el text amb for (char c : texto) i salta el que no sigui lletra amb isalpha(c).",
                "Loop with for (char c : texto) and skip non-letters with isalpha(c).",
            ),
            L(
                "Pasa la letra a minúscula con tolower(c) y compárala con las 5 vocales usando ||.",
                "Passa la lletra a minúscula amb tolower(c) i compara-la amb les 5 vocals fent servir ||.",
                "Lower-case it with tolower(c) and compare with the 5 vowels using ||.",
            ),
        ],
    ),
    Exercise(
        slug="ini-palindromo",
        course=COURSE,
        level=4,
        lang="cpp",
        minutes=25,
        title=L("¿Se lee igual al revés?", "Es llegeix igual al revés?", "Does it read the same backwards?"),
        statement=L(
            "Lee una línea y di si es un palíndromo ignorando los espacios y las mayúsculas: muestra «Es palíndromo» o «No es palíndromo». Escribe una función bool es_palindromo(string s).",
            "Llegeix una línia i digues si és un palíndrom ignorant els espais i les majúscules: mostra «Es palíndromo» o «No es palíndromo». Escriu una funció bool es_palindromo(string s).",
            "Read a line and say whether it's a palindrome ignoring spaces and case: print «Es palíndromo» or «No es palíndromo». Write a function bool es_palindromo(string s).",
        ),
        objectives=[
            L(
                "Construir un string nuevo filtrando caracteres.",
                "Construir un string nou filtrant caràcters.",
                "Build a new string by filtering characters.",
            ),
            L(
                "Comparar desde los dos extremos con dos índices.",
                "Comparar des dels dos extrems amb dos índexs.",
                "Compare from both ends with two indices.",
            ),
            L("Devolver bool desde una función.", "Retornar bool des d'una funció.", "Return a bool from a function."),
        ],
        concepts=["string", "functions", "bool", "while"],
        starter="#include <iostream>\n#include <string>\n#include <cctype>\nusing namespace std;\n\nint main() {\n    string linea;\n    getline(cin, linea);\n    \n    return 0;\n}\n",
        solution='#include <iostream>\n#include <string>\n#include <cctype>\nusing namespace std;\n\nbool es_palindromo(string s) {\n    string limpio = "";\n    for (char c : s) {\n        if (c != \' \') {\n            limpio.push_back(tolower(c));\n        }\n    }\n    int i = 0;\n    int j = limpio.length() - 1;\n    while (i < j) {\n        if (limpio[i] != limpio[j]) {\n            return false;\n        }\n        i++;\n        j--;\n    }\n    return true;\n}\n\nint main() {\n    string linea;\n    getline(cin, linea);\n    if (es_palindromo(linea)) {\n        cout << "Es palíndromo" << endl;\n    } else {\n        cout << "No es palíndromo" << endl;\n    }\n    return 0;\n}\n',
        inputs=["Anita lava la tina", "MichiCode", "Ana", "a", "Yo hago yoga hoy"],
        requirements=[
            R(
                "func",
                "function",
                L(
                    "Define bool es_palindromo(string s)",
                    "Defineix bool es_palindromo(string s)",
                    "Defines bool es_palindromo(string s)",
                ),
                name="es_palindromo",
                params=1,
            )
        ],
        hints=[
            L(
                "Dentro de la función, crea un string vacío y añade con push_back cada letra que no sea espacio, ya en minúscula.",
                "Dins de la funció, crea un string buit i afegeix amb push_back cada lletra que no sigui espai, ja en minúscula.",
                "Inside the function create an empty string and push_back each non-space letter, already lower-cased.",
            ),
            L(
                "Usa dos índices: i desde el principio y j desde el final (length() − 1). Mientras i < j, compara y acércalos.",
                "Fes servir dos índexs: i des del principi i j des del final (length() − 1). Mentre i < j, compara i acosta'ls.",
                "Use two indices: i from the start and j from the end (length() − 1). While i < j, compare and move them closer.",
            ),
            L(
                "En cuanto dos letras no coincidan, return false; si el bucle termina, return true.",
                "Tan bon punt dues lletres no coincideixin, return false; si el bucle acaba, return true.",
                "As soon as two letters differ, return false; if the loop finishes, return true.",
            ),
        ],
    ),
    Exercise(
        slug="ini-notas",
        course=COURSE,
        level=5,
        lang="cpp",
        minutes=30,
        title=L("Las notas de la clase", "Les notes de la classe", "Class grades"),
        statement=L(
            "Lee n y después n líneas con un nombre (una palabra) y una nota (decimal de 0 a 10). Muestra:\nMedia: M   (un decimal)\nMejor: NOMBRE (NOTA)   (nota con un decimal; si hay empate, el primero)\nAprobados: A de n   (nota ≥ 5)",
            "Llegeix n i després n línies amb un nom (una paraula) i una nota (decimal de 0 a 10). Mostra:\nMedia: M   (un decimal)\nMejor: NOMBRE (NOTA)   (nota amb un decimal; si hi ha empat, el primer)\nAprobados: A de n   (nota ≥ 5)",
            "Read n and then n lines with a name (one word) and a grade (decimal from 0 to 10). Print:\nMedia: M   (one decimal)\nMejor: NAME (GRADE)   (grade with one decimal; on ties, the first one)\nAprobados: A de n   (grade ≥ 5)",
        ),
        objectives=[
            L(
                "Usar dos vectores paralelos (nombres y notas).",
                "Fer servir dos vectors paral·lels (noms i notes).",
                "Use two parallel vectors (names and grades).",
            ),
            L(
                "Calcular media, máximo y recuento en un recorrido.",
                "Calcular mitjana, màxim i recompte en un recorregut.",
                "Compute average, maximum and count in one pass.",
            ),
        ],
        concepts=["vector", "string", "max", "iomanip"],
        starter="#include <iostream>\n#include <vector>\n#include <string>\n#include <iomanip>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    vector<string> nombres;\n    vector<double> notas;\n    \n    return 0;\n}\n",
        solution='#include <iostream>\n#include <vector>\n#include <string>\n#include <iomanip>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    vector<string> nombres;\n    vector<double> notas;\n    for (int i = 0; i < n; i++) {\n        string nombre;\n        double nota;\n        cin >> nombre >> nota;\n        nombres.push_back(nombre);\n        notas.push_back(nota);\n    }\n    double suma = 0;\n    int mejor = 0;\n    int aprobados = 0;\n    for (int i = 0; i < n; i++) {\n        suma += notas[i];\n        if (notas[i] > notas[mejor]) {\n            mejor = i;\n        }\n        if (notas[i] >= 5) {\n            aprobados++;\n        }\n    }\n    cout << fixed << setprecision(1);\n    cout << "Media: " << suma / n << endl;\n    cout << "Mejor: " << nombres[mejor] << " (" << notas[mejor] << ")" << endl;\n    cout << "Aprobados: " << aprobados << " de " << n << endl;\n    return 0;\n}\n',
        inputs=["3\nHugo 7.5\nLucia 9\nPau 4.25", "1\nOna 5", "4\nA 3\nB 8\nC 8\nD 4.9"],
        requirements=[R("vector", "array", L("Usa vectores", "Fa servir vectors", "Uses vectors"))],
        hints=[
            L(
                "En un for, lee nombre y nota con cin >> nombre >> nota; y guárdalos con push_back en sus vectores.",
                "En un for, llegeix nom i nota amb cin >> nombre >> nota; i desa'ls amb push_back als seus vectors.",
                "In a for, read name and grade with cin >> nombre >> nota; and push_back each into its vector.",
            ),
            L(
                "Guarda la posición del mejor (no la nota): así sabes también su nombre.",
                "Desa la posició del millor (no la nota): així en saps també el nom.",
                "Keep the position of the best (not the grade): then you also know the name.",
            ),
            L(
                "Cambia de mejor solo si la nota es estrictamente mayor, para quedarte con el primero en caso de empate.",
                "Canvia de millor només si la nota és estrictament més gran, per quedar-te amb el primer en cas d'empat.",
                "Change the best only when the grade is strictly greater, so the first one wins ties.",
            ),
        ],
    ),
    Exercise(
        slug="ini-cesar",
        course=COURSE,
        level=6,
        lang="cpp",
        minutes=35,
        title=L("Cifrado César de MichiCode", "Xifratge Cèsar del MichiCode", "MichiCode's Caesar cipher"),
        statement=L(
            "La primera línea tiene un desplazamiento k (puede ser negativo o mayor que 26). La segunda, un texto. Cifra cada letra moviéndola k posiciones en el alfabeto inglés (a–z), dando la vuelta al llegar al final y respetando mayúsculas. El resto de caracteres no cambia. Muestra el texto cifrado.\nEjemplo: k = 3, «Hola, Zoe!» → «Krod, Crh!»",
            "La primera línia té un desplaçament k (pot ser negatiu o més gran que 26). La segona, un text. Xifra cada lletra movent-la k posicions a l'alfabet anglès (a–z), donant la volta en arribar al final i respectant majúscules. La resta de caràcters no canvia. Mostra el text xifrat.\nExemple: k = 3, «Hola, Zoe!» → «Krod, Crh!»",
            "The first line holds a shift k (it may be negative or larger than 26). The second, a text. Encrypt each letter by moving it k positions in the English alphabet (a–z), wrapping around and keeping its case. Other characters don't change. Print the encrypted text.\nExample: k = 3, «Hola, Zoe!» → «Krod, Crh!»",
        ),
        objectives=[
            L(
                "Tratar los caracteres como números (aritmética con 'a' y 'A').",
                "Tractar els caràcters com a números (aritmètica amb 'a' i 'A').",
                "Treat characters as numbers (arithmetic with 'a' and 'A').",
            ),
            L(
                "Normalizar un resto negativo: ((x % 26) + 26) % 26.",
                "Normalitzar un residu negatiu: ((x % 26) + 26) % 26.",
                "Normalise a negative remainder: ((x % 26) + 26) % 26.",
            ),
            L(
                "Escribir una función que transforme un carácter.",
                "Escriure una funció que transformi un caràcter.",
                "Write a function that transforms one character.",
            ),
        ],
        concepts=["char", "modulo", "functions", "getline"],
        starter="#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    int k;\n    string texto;\n    cin >> k;\n    \n    return 0;\n}\n",
        solution="#include <iostream>\n#include <string>\n#include <cctype>\nusing namespace std;\n\nchar mover(char c, int k) {\n    int d = ((k % 26) + 26) % 26;\n    if (isupper(c)) {\n        return 'A' + (c - 'A' + d) % 26;\n    }\n    if (islower(c)) {\n        return 'a' + (c - 'a' + d) % 26;\n    }\n    return c;\n}\n\nint main() {\n    int k;\n    string texto;\n    cin >> k;\n    getline(cin, texto);\n    getline(cin, texto);\n    string cifrado = \"\";\n    for (char c : texto) {\n        cifrado.push_back(mover(c, k));\n    }\n    cout << cifrado << endl;\n    return 0;\n}\n",
        inputs=["3\nHola, Zoe!", "-1\nabc XYZ", "29\nMichiCode 2026", "0\nSin cambios.", "-27\nZorro"],
        requirements=[
            R(
                "func",
                "functions",
                L(
                    "Define una función para mover una letra",
                    "Defineix una funció per moure una lletra",
                    "Defines a function that shifts a letter",
                ),
                min=1,
            )
        ],
        hints=[
            L(
                "Después de cin >> k queda un salto de línea pendiente: llama a getline dos veces (la primera lo consume).",
                "Després de cin >> k queda un salt de línia pendent: crida getline dues vegades (la primera el consumeix).",
                "After cin >> k a line break is left over: call getline twice (the first call consumes it).",
            ),
            L(
                "Para una minúscula: posición = c − 'a' (de 0 a 25); nueva = (posición + d) % 26; carácter = 'a' + nueva.",
                "Per a una minúscula: posició = c − 'a' (de 0 a 25); nova = (posició + d) % 26; caràcter = 'a' + nova.",
                "For a lower-case letter: position = c − 'a' (0 to 25); new = (position + d) % 26; character = 'a' + new.",
            ),
            L(
                "Con k negativo, % puede dar negativo: calcula d = ((k % 26) + 26) % 26 una vez y usa d.",
                "Amb k negatiu, % pot donar negatiu: calcula d = ((k % 26) + 26) % 26 un cop i fes servir d.",
                "With negative k, % can be negative: compute d = ((k % 26) + 26) % 26 once and use d.",
            ),
        ],
    ),
]
