"""k-rob · C++ para robótica: streams, conditions, vectors, strings and algorithms."""

from backend.content.base import Exercise, L, R

COURSE = "k-rob"
HEAD = "#include <iostream>\nusing namespace std;\n\nint main() {\n"

EXERCISES = [
    Exercise(
        slug="rob-saludo",
        course=COURSE,
        level=1,
        lang="cpp",
        minutes=8,
        title=L("El robot saluda", "El robot saluda", "The robot says hello"),
        statement=L(
            "Lee un nombre (una palabra) y muestra:\nHola, NOMBRE! Soy R2-Michi.",
            "Llegeix un nom (una paraula) i mostra:\nHola, NOMBRE! Soy R2-Michi.",
            "Read a name (one word) and print:\nHola, NOMBRE! Soy R2-Michi.",
        ),
        objectives=[
            L(
                "Leer con cin y mostrar con cout.",
                "Llegir amb cin i mostrar amb cout.",
                "Read with cin and print with cout.",
            ),
            L("Usar el tipo string.", "Fer servir el tipus string.", "Use the string type."),
        ],
        concepts=["cin", "cout", "string"],
        starter="#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    string nombre;\n    \n    return 0;\n}\n",
        solution='#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    string nombre;\n    cin >> nombre;\n    cout << "Hola, " << nombre << "! Soy R2-Michi." << endl;\n    return 0;\n}\n',
        inputs=["Aina", "Pol", "Mishi"],
        requirements=[R("cin", "uses", L("Lee con cin", "Llegeix amb cin", "Reads with cin"), node="cin")],
        hints=[
            L(
                "cin >> nombre; guarda la palabra escrita en la variable.",
                "cin >> nombre; desa la paraula escrita a la variable.",
                "cin >> nombre; stores the typed word in the variable.",
            ),
            L(
                "cout encadena trozos con <<: el texto fijo entre comillas y la variable sin comillas.",
                "cout encadena trossos amb <<: el text fix entre cometes i la variable sense cometes.",
                "cout chains pieces with <<: fixed text in quotes, the variable without quotes.",
            ),
            L(
                "Termina con << endl para saltar de línea. Fíjate en la coma y el espacio de «Hola, ».",
                "Acaba amb << endl per saltar de línia. Fixa't en la coma i l'espai de «Hola, ».",
                "Finish with << endl for a line break. Mind the comma and space in «Hola, ».",
            ),
        ],
    ),
    Exercise(
        slug="rob-bateria",
        course=COURSE,
        level=2,
        lang="cpp",
        minutes=12,
        title=L("Batería del robot", "Bateria del robot", "Robot battery"),
        statement=L(
            "Lee el porcentaje de batería (entero) y muestra su estado:\n100 a 80 → Batería llena\n79 a 30 → Batería media\n29 a 1 → Batería baja\n0 → Batería agotada\nFuera de 0..100 → Lectura incorrecta",
            "Llegeix el percentatge de bateria (enter) i mostra'n l'estat:\n100 a 80 → Batería llena\n79 a 30 → Batería media\n29 a 1 → Batería baja\n0 → Batería agotada\nFora de 0..100 → Lectura incorrecta",
            "Read the battery percentage (integer) and print its state:\n100 to 80 → Batería llena\n79 to 30 → Batería media\n29 to 1 → Batería baja\n0 → Batería agotada\nOutside 0..100 → Lectura incorrecta",
        ),
        objectives=[
            L(
                "Ordenar las condiciones de una cadena else if.",
                "Ordenar les condicions d'una cadena else if.",
                "Order the conditions of an else-if chain.",
            ),
            L(
                "Validar la entrada antes de usarla.",
                "Validar l'entrada abans de fer-la servir.",
                "Validate input before using it.",
            ),
        ],
        concepts=["else-if", "logic", "validation"],
        starter=HEAD + "    int bateria;\n    cin >> bateria;\n    \n    return 0;\n}\n",
        solution=HEAD
        + '    int bateria;\n    cin >> bateria;\n    if (bateria < 0 || bateria > 100) {\n        cout << "Lectura incorrecta" << endl;\n    } else if (bateria >= 80) {\n        cout << "Batería llena" << endl;\n    } else if (bateria >= 30) {\n        cout << "Batería media" << endl;\n    } else if (bateria > 0) {\n        cout << "Batería baja" << endl;\n    } else {\n        cout << "Batería agotada" << endl;\n    }\n    return 0;\n}\n',
        inputs=["95", "30", "29", "0", "101", "-4", "80"],
        requirements=[R("if", "uses", L("Usa if / else if", "Fa servir if / else if", "Uses if / else if"), node="if")],
        hints=[
            L(
                "Comprueba primero el caso imposible (menos de 0 o más de 100).",
                "Comprova primer el cas impossible (menys de 0 o més de 100).",
                "Check the impossible case first (below 0 or above 100).",
            ),
            L(
                "Después ve de mayor a menor: >= 80, luego >= 30… Cada else if solo se mira si los anteriores fallan.",
                "Després ves de més gran a més petit: >= 80, després >= 30… Cada else if només es mira si els anteriors fallen.",
                "Then go from high to low: >= 80, then >= 30… Each else if is checked only if the previous ones fail.",
            ),
            L(
                "Revisa los bordes con las pruebas: 80, 30, 29, 0 y 100.",
                "Revisa les vores amb les proves: 80, 30, 29, 0 i 100.",
                "Check the edges with the tests: 80, 30, 29, 0 and 100.",
            ),
        ],
    ),
    Exercise(
        slug="rob-sensor",
        course=COURSE,
        level=3,
        lang="cpp",
        minutes=20,
        title=L("El sensor de distancia", "El sensor de distància", "The distance sensor"),
        statement=L(
            "Lee n (n ≥ 1) y después n distancias en centímetros (con decimales). Guárdalas en un vector y muestra con dos decimales:\nMínima: X\nMáxima: Y\nMedia: Z",
            "Llegeix n (n ≥ 1) i després n distàncies en centímetres (amb decimals). Desa-les en un vector i mostra amb dos decimals:\nMínima: X\nMáxima: Y\nMedia: Z",
            "Read n (n ≥ 1) and then n distances in centimetres (with decimals). Store them in a vector and print with two decimals:\nMínima: X\nMáxima: Y\nMedia: Z",
        ),
        objectives=[
            L(
                "Guardar datos en un vector con push_back.",
                "Desar dades en un vector amb push_back.",
                "Store data in a vector with push_back.",
            ),
            L(
                "Recorrer el vector para calcular mínimo, máximo y media.",
                "Recórrer el vector per calcular mínim, màxim i mitjana.",
                "Traverse the vector to compute min, max and average.",
            ),
            L(
                "Formatear con fixed y setprecision.",
                "Formatar amb fixed i setprecision.",
                "Format with fixed and setprecision.",
            ),
        ],
        concepts=["vector", "for", "min-max", "iomanip"],
        starter="#include <iostream>\n#include <vector>\n#include <iomanip>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    vector<double> d;\n    \n    return 0;\n}\n",
        solution='#include <iostream>\n#include <vector>\n#include <iomanip>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    vector<double> d;\n    for (int i = 0; i < n; i++) {\n        double x;\n        cin >> x;\n        d.push_back(x);\n    }\n    double minimo = d[0];\n    double maximo = d[0];\n    double suma = 0;\n    for (double x : d) {\n        if (x < minimo) minimo = x;\n        if (x > maximo) maximo = x;\n        suma += x;\n    }\n    cout << fixed << setprecision(2);\n    cout << "Mínima: " << minimo << endl;\n    cout << "Máxima: " << maximo << endl;\n    cout << "Media: " << suma / n << endl;\n    return 0;\n}\n',
        inputs=["4\n12.5 30 7.25 18", "1\n100", "5\n-3 4.5 4.5 0 10", "3\n2.333 2.333 2.334"],
        requirements=[
            R(
                "vector",
                "array",
                L(
                    "Guarda las distancias en un vector",
                    "Desa les distàncies en un vector",
                    "Stores the distances in a vector",
                ),
            ),
            R("push", "uses", L("Usa push_back", "Fa servir push_back", "Uses push_back"), node="mcall"),
        ],
        hints=[
            L(
                "Lee cada distancia en un double x y añádela con d.push_back(x).",
                "Llegeix cada distància en un double x i afegeix-la amb d.push_back(x).",
                "Read each distance into a double x and add it with d.push_back(x).",
            ),
            L(
                "Empieza mínimo y máximo con d[0] (no con 0): así funciona aunque haya negativos.",
                "Comença mínim i màxim amb d[0] (no amb 0): així funciona encara que hi hagi negatius.",
                "Start min and max with d[0] (not 0): that way it works even with negatives.",
            ),
            L(
                "cout << fixed << setprecision(2); hace que todos los decimales siguientes salgan con 2 cifras (necesita #include <iomanip>).",
                "cout << fixed << setprecision(2); fa que tots els decimals següents surtin amb 2 xifres (necessita #include <iomanip>).",
                "cout << fixed << setprecision(2); prints every following decimal with 2 digits (needs #include <iomanip>).",
            ),
        ],
    ),
    Exercise(
        slug="rob-cuadricula",
        course=COURSE,
        level=4,
        lang="cpp",
        minutes=25,
        title=L("Paseo por la cuadrícula", "Passeig per la quadrícula", "Grid walk"),
        statement=L(
            "El robot empieza en (0, 0). Lee una palabra de órdenes: N (y+1), S (y-1), E (x+1), O (x-1). Las letras pueden venir en minúscula; cualquier otro carácter se ignora. Muestra:\nPosición: (x, y)\nDistancia: D   (distancia Manhattan |x| + |y|)\nIgnorados: K",
            "El robot comença a (0, 0). Llegeix una paraula d'ordres: N (y+1), S (y-1), E (x+1), O (x-1). Les lletres poden venir en minúscula; qualsevol altre caràcter s'ignora. Mostra:\nPosición: (x, y)\nDistancia: D   (distància Manhattan |x| + |y|)\nIgnorados: K",
            "The robot starts at (0, 0). Read a word of commands: N (y+1), S (y-1), E (x+1), O (x-1). Letters may be lower case; any other character is ignored. Print:\nPosición: (x, y)\nDistancia: D   (Manhattan distance |x| + |y|)\nIgnorados: K",
        ),
        objectives=[
            L(
                "Recorrer los caracteres de un string.",
                "Recórrer els caràcters d'un string.",
                "Go through the characters of a string.",
            ),
            L("Normalizar con toupper.", "Normalitzar amb toupper.", "Normalise with toupper."),
            L(
                "Actualizar varias variables de estado.",
                "Actualitzar diverses variables d'estat.",
                "Update several state variables.",
            ),
        ],
        concepts=["string", "foreach", "char", "abs"],
        starter="#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    string ordenes;\n    cin >> ordenes;\n    int x = 0, y = 0;\n    \n    return 0;\n}\n",
        solution='#include <iostream>\n#include <string>\n#include <cctype>\n#include <cmath>\nusing namespace std;\n\nint main() {\n    string ordenes;\n    cin >> ordenes;\n    int x = 0, y = 0, ignorados = 0;\n    for (char c : ordenes) {\n        char o = toupper(c);\n        if (o == \'N\') {\n            y++;\n        } else if (o == \'S\') {\n            y--;\n        } else if (o == \'E\') {\n            x++;\n        } else if (o == \'O\') {\n            x--;\n        } else {\n            ignorados++;\n        }\n    }\n    cout << "Posición: (" << x << ", " << y << ")" << endl;\n    cout << "Distancia: " << abs(x) + abs(y) << endl;\n    cout << "Ignorados: " << ignorados << endl;\n    return 0;\n}\n',
        inputs=["NNEESO", "nnnSx", "OOOO", "N?E!S*O", "eeeeennnnn"],
        requirements=[
            R(
                "loop",
                "loop",
                L("Recorre las órdenes con un bucle", "Recorre les ordres amb un bucle", "Loops over the commands"),
            )
        ],
        hints=[
            L(
                "for (char c : ordenes) te da cada letra de la palabra, una por vuelta.",
                "for (char c : ordenes) et dona cada lletra de la paraula, una per volta.",
                "for (char c : ordenes) gives you each letter of the word, one per round.",
            ),
            L(
                "toupper(c) (de <cctype>) convierte 'n' en 'N': así solo comparas mayúsculas.",
                "toupper(c) (de <cctype>) converteix 'n' en 'N': així només compares majúscules.",
                "toupper(c) (from <cctype>) turns 'n' into 'N': then you only compare capitals.",
            ),
            L(
                "abs(x) (de <cmath>) da el valor sin signo. La salida tiene paréntesis y una coma con espacio.",
                "abs(x) (de <cmath>) dona el valor sense signe. La sortida té parèntesis i una coma amb espai.",
                "abs(x) (from <cmath>) gives the value without sign. The output has parentheses and a comma with a space.",
            ),
        ],
    ),
    Exercise(
        slug="rob-paquetes",
        course=COURSE,
        level=5,
        lang="cpp",
        minutes=30,
        title=L("Ordenar paquetes", "Ordenar paquets", "Sorting parcels"),
        statement=L(
            "Lee n (n ≥ 1) y n pesos en kg (con decimales). Muestra los pesos ordenados de menor a mayor en una línea, separados por un espacio y con un decimal. Después muestra «Mediana: M» con un decimal: el del centro si n es impar, o la media de los dos centrales si es par.\nEscribe una función double mediana(vector<double> v) que reciba el vector ya ordenado.",
            "Llegeix n (n ≥ 1) i n pesos en kg (amb decimals). Mostra els pesos ordenats de menor a major en una línia, separats per un espai i amb un decimal. Després mostra «Mediana: M» amb un decimal: el del centre si n és senar, o la mitjana dels dos centrals si és parell.\nEscriu una funció double mediana(vector<double> v) que rebi el vector ja ordenat.",
            "Read n (n ≥ 1) and n weights in kg (with decimals). Print the weights sorted from lowest to highest on one line, separated by a space and with one decimal. Then print «Mediana: M» with one decimal: the middle one if n is odd, or the average of the two middle ones if even.\nWrite a function double mediana(vector<double> v) receiving the already sorted vector.",
        ),
        objectives=[
            L(
                "Usar sort de <algorithm> con begin() y end().",
                "Fer servir sort d'<algorithm> amb begin() i end().",
                "Use sort from <algorithm> with begin() and end().",
            ),
            L("Pasar un vector a una función.", "Passar un vector a una funció.", "Pass a vector to a function."),
            L(
                "Razonar con índices: n / 2 y n / 2 - 1.",
                "Raonar amb índexs: n / 2 i n / 2 - 1.",
                "Reason with indices: n / 2 and n / 2 - 1.",
            ),
        ],
        concepts=["vector", "sort", "functions", "iomanip"],
        starter="#include <iostream>\n#include <vector>\n#include <algorithm>\n#include <iomanip>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    \n    return 0;\n}\n",
        solution='#include <iostream>\n#include <vector>\n#include <algorithm>\n#include <iomanip>\nusing namespace std;\n\ndouble mediana(vector<double> v) {\n    int n = v.size();\n    if (n % 2 == 1) {\n        return v[n / 2];\n    }\n    return (v[n / 2 - 1] + v[n / 2]) / 2;\n}\n\nint main() {\n    int n;\n    cin >> n;\n    vector<double> pesos;\n    for (int i = 0; i < n; i++) {\n        double p;\n        cin >> p;\n        pesos.push_back(p);\n    }\n    sort(pesos.begin(), pesos.end());\n    cout << fixed << setprecision(1);\n    for (int i = 0; i < n; i++) {\n        if (i > 0) cout << " ";\n        cout << pesos[i];\n    }\n    cout << endl;\n    cout << "Mediana: " << mediana(pesos) << endl;\n    return 0;\n}\n',
        inputs=["5\n3.2 1.5 9 4.4 2", "4\n10 2 8 4", "1\n7.75", "6\n5 5 1 9 3 3"],
        requirements=[
            R("sort", "calls", L("Ordena con sort", "Ordena amb sort", "Sorts with sort"), name="sort"),
            R(
                "func",
                "function",
                L(
                    "Define double mediana(vector<double> v)",
                    "Defineix double mediana(vector<double> v)",
                    "Defines double mediana(vector<double> v)",
                ),
                name="mediana",
                params=1,
            ),
        ],
        hints=[
            L(
                "sort(pesos.begin(), pesos.end()); ordena todo el vector de menor a mayor.",
                "sort(pesos.begin(), pesos.end()); ordena tot el vector de menor a major.",
                "sort(pesos.begin(), pesos.end()); sorts the whole vector ascending.",
            ),
            L(
                "En la función: si v.size() es impar, la mediana es v[n / 2]; si es par, (v[n / 2 - 1] + v[n / 2]) / 2.",
                "A la funció: si v.size() és senar, la mediana és v[n / 2]; si és parell, (v[n / 2 - 1] + v[n / 2]) / 2.",
                "In the function: if v.size() is odd the median is v[n / 2]; if even, (v[n / 2 - 1] + v[n / 2]) / 2.",
            ),
            L(
                "Para separar con espacios sin dejar uno al final, escribe el espacio antes de cada elemento excepto el primero.",
                "Per separar amb espais sense deixar-ne un al final, escriu l'espai abans de cada element excepte el primer.",
                "To separate with spaces without a trailing one, print the space before each element except the first.",
            ),
        ],
    ),
    Exercise(
        slug="rob-picos",
        course=COURSE,
        level=6,
        lang="cpp",
        minutes=40,
        title=L("Picos y rachas del sensor", "Pics i ratxes del sensor", "Sensor peaks and runs"),
        statement=L(
            "Lee n (n ≥ 1) y n lecturas enteras del sensor. Muestra:\nPicos: las posiciones (empezando en 0) de las lecturas estrictamente mayores que sus dos vecinas, separadas por espacios, o «ninguno». La primera y la última no pueden ser pico.\nRacha: la longitud de la secuencia consecutiva estrictamente creciente más larga (una sola lectura cuenta como 1).",
            "Llegeix n (n ≥ 1) i n lectures enteres del sensor. Mostra:\nPicos: les posicions (començant per 0) de les lectures estrictament més grans que les seves dues veïnes, separades per espais, o «ninguno». La primera i l'última no poden ser pic.\nRacha: la longitud de la seqüència consecutiva estrictament creixent més llarga (una sola lectura compta com 1).",
            "Read n (n ≥ 1) and n integer sensor readings. Print:\nPicos: the positions (starting at 0) of readings strictly greater than both neighbours, separated by spaces, or «ninguno». The first and last can't be peaks.\nRacha: the length of the longest strictly increasing consecutive run (a single reading counts as 1).",
        ),
        objectives=[
            L(
                "Comparar cada elemento con sus vecinos sin salirse del vector.",
                "Comparar cada element amb els seus veïns sense sortir-se del vector.",
                "Compare each element with its neighbours without leaving the vector.",
            ),
            L(
                "Mantener una racha actual y la mejor.",
                "Mantenir una ratxa actual i la millor.",
                "Keep a current run and the best one.",
            ),
            L("Separar el trabajo en funciones.", "Separar la feina en funcions.", "Split the work into functions."),
        ],
        concepts=["vector", "functions", "boundaries", "max"],
        starter="#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    vector<int> v(n, 0);\n    for (int i = 0; i < n; i++) {\n        cin >> v[i];\n    }\n    \n    return 0;\n}\n",
        solution='#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\n\nint racha(vector<int> v) {\n    int mejor = 1;\n    int actual = 1;\n    for (int i = 1; i < v.size(); i++) {\n        if (v[i] > v[i - 1]) {\n            actual++;\n        } else {\n            actual = 1;\n        }\n        mejor = max(mejor, actual);\n    }\n    return mejor;\n}\n\nint main() {\n    int n;\n    cin >> n;\n    vector<int> v(n, 0);\n    for (int i = 0; i < n; i++) {\n        cin >> v[i];\n    }\n    cout << "Picos:";\n    int picos = 0;\n    for (int i = 1; i + 1 < n; i++) {\n        if (v[i] > v[i - 1] && v[i] > v[i + 1]) {\n            cout << " " << i;\n            picos++;\n        }\n    }\n    if (picos == 0) cout << " ninguno";\n    cout << endl;\n    cout << "Racha: " << racha(v) << endl;\n    return 0;\n}\n',
        inputs=["7\n1 3 2 4 5 6 2", "3\n5 5 5", "1\n9", "8\n1 2 3 1 2 3 4 0", "5\n9 7 5 3 1", "6\n0 4 0 4 0 4"],
        requirements=[
            R(
                "func",
                "functions",
                L(
                    "Define al menos una función propia",
                    "Defineix almenys una funció pròpia",
                    "Defines at least one function of your own",
                ),
                min=1,
            ),
            R(
                "vector",
                "array",
                L(
                    "Guarda las lecturas en un vector",
                    "Desa les lectures en un vector",
                    "Stores the readings in a vector",
                ),
            ),
        ],
        hints=[
            L(
                "Un pico necesita vecino a la izquierda y a la derecha: recorre i desde 1 mientras i + 1 < n.",
                "Un pic necessita veí a l'esquerra i a la dreta: recorre i des d'1 mentre i + 1 < n.",
                "A peak needs a left and a right neighbour: loop i from 1 while i + 1 < n.",
            ),
            L(
                "Para la racha: actual crece si v[i] > v[i - 1]; si no, vuelve a 1. Después de cada paso, mejor = max(mejor, actual).",
                "Per a la ratxa: actual creix si v[i] > v[i - 1]; si no, torna a 1. Després de cada pas, mejor = max(mejor, actual).",
                "For the run: actual grows if v[i] > v[i - 1]; otherwise it resets to 1. After each step, mejor = max(mejor, actual).",
            ),
            L(
                'Escribe «Picos:» primero y añade " " << i por cada pico; si no hubo ninguno, añade " ninguno".',
                'Escriu «Picos:» primer i afegeix " " << i per cada pic; si no n\'hi ha hagut cap, afegeix " ninguno".',
                'Print «Picos:» first and append " " << i for each peak; if there were none, append " ninguno".',
            ),
        ],
    ),
]
