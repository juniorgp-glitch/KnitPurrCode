"""Engine tests: compilation diagnostics, C / C++ semantics and grading."""

from backend.engine import compile_code, evaluate, run_code


def out(code: str, lang: str = "c", stdin: str = "") -> str:
    result = run_code(code, lang, stdin)
    assert result["compile"]["ok"], result["compile"]["diagnostics"]
    assert result["run"]["error"] is None, result["run"]["error"]
    return result["run"]["stdout"]


def codes(code: str, lang: str = "c") -> list[str]:
    return [d["code"] for d in compile_code(code, lang)["diagnostics"] if d["severity"] == "error"]


C_HEADER = "#include <stdio.h>\n"


def test_printf_formats_and_integer_division():
    code = (
        C_HEADER
        + r"""
int main() {
    int a = 7, b = 2;
    float f = a / b;
    double d = (double)a / b;
    printf("%d %d %.2f %.3f %5d|%-4d|%c %x %%\n", a / b, a % b, f, d, 42, 3, 'A' + 1, 255);
    printf("%d\n", -7 / 2);
    printf("%d\n", -7 % 2);
    return 0;
}
"""
    )
    assert out(code) == "3 1 3.00 3.500    42|3   |B ff %\n-3\n-1\n"


def test_scanf_loop_and_arrays():
    code = (
        C_HEADER
        + r"""
int main() {
    int n, v[10], suma = 0;
    scanf("%d", &n);
    for (int i = 0; i < n; i++) {
        scanf("%d", &v[i]);
        suma += v[i];
    }
    printf("Suma: %d\nMedia: %.1f\n", suma, (float)suma / n);
    return 0;
}
"""
    )
    assert out(code, stdin="4\n1 2 3 4\n") == "Suma: 10\nMedia: 2.5\n"


def test_strings_and_functions():
    code = (
        C_HEADER
        + "#include <string.h>\n#include <ctype.h>\n"
        + r"""
int es_palindromo(char s[]) {
    int i = 0, j = strlen(s) - 1;
    while (i < j) {
        if (tolower(s[i]) != tolower(s[j])) return 0;
        i++;
        j--;
    }
    return 1;
}

int main() {
    char palabra[30];
    scanf("%s", palabra);
    if (es_palindromo(palabra)) printf("%s es palindromo\n", palabra);
    else printf("%s no es palindromo\n", palabra);
    return 0;
}
"""
    )
    assert out(code, stdin="Reconocer") == "Reconocer es palindromo\n"


def test_recursion_and_math():
    code = (
        C_HEADER
        + "#include <math.h>\n"
        + r"""
long long factorial(int n) {
    if (n <= 1) return 1;
    return n * factorial(n - 1);
}
int main() {
    printf("%lld %.4f %.1f\n", factorial(15), sqrt(2), pow(2, 10));
    return 0;
}
"""
    )
    assert out(code) == "1307674368000 1.4142 1024.0\n"


def test_cpp_streams_vectors_algorithms():
    code = r"""#include <iostream>
#include <vector>
#include <string>
#include <algorithm>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> v;
    for (int i = 0; i < n; i++) {
        int x;
        cin >> x;
        v.push_back(x);
    }
    sort(v.begin(), v.end());
    for (int x : v) cout << x << " ";
    cout << endl;
    string nombre;
    cin >> nombre;
    cout << "Hola, " + nombre << "! " << nombre.length() << endl;
    cout << max(3, 9) << " " << 10 / 4.0 << endl;
    return 0;
}
"""
    assert out(code, "cpp", "3\n5 1 4\nAna") == "1 4 5 \nHola, Ana! 3\n9 2.5\n"


def test_cin_until_eof_and_getline():
    code = r"""#include <iostream>
#include <string>
using namespace std;
int main() {
    string linea;
    getline(cin, linea);
    int x, total = 0;
    while (cin >> x) total += x;
    cout << linea << ": " << total << endl;
    return 0;
}
"""
    assert out(code, "cpp", "mi lista\n1 2 3\n4") == "mi lista: 10\n"


def test_compile_errors_are_educational():
    assert "syntax_expected" in codes("int main() { int x = 5 return 0; }")
    assert "missing_header" in codes('int main() { printf("hola"); return 0; }')
    assert "scanf_needs_amp" in codes(C_HEADER + 'int main() { int x; scanf("%d", x); return 0; }')
    assert "scanf_double" in codes(C_HEADER + 'int main() { double x; scanf("%f", &x); return 0; }')
    assert "format_type" in codes(C_HEADER + 'int main() { double x = 1; printf("%d", x); return 0; }')
    assert "format_count" in codes(C_HEADER + 'int main() { printf("%d %d", 1); return 0; }')
    assert "undeclared" in codes(C_HEADER + "int main() { y = 3; return 0; }")
    assert "assign_const" in codes(C_HEADER + "int main() { const int x = 1; x = 2; return 0; }")
    assert "cpp_only" in codes(C_HEADER + "int main() { cout << 1; return 0; }")
    assert "needs_std" in codes("#include <iostream>\nint main() { cout << 1; return 0; }", "cpp")
    assert "undeclared_function" in codes(
        C_HEADER + "int main() { doble(2); return 0; }\nint doble(int x) { return 2 * x; }"
    )
    assert "mod_float" in codes(C_HEADER + "int main() { double x = 5.0 % 2; return 0; }")
    assert "no_main" in codes(C_HEADER + "int f() { return 1; }")
    assert "empty_slot" in codes(C_HEADER + "int main() { int x = __; return 0; }")


def test_runtime_errors_and_limits():
    loop = run_code(C_HEADER + 'int main() { int i = 0; while (i < 10) { printf("x"); } return 0; }', "c")
    assert loop["run"]["error"]["code"] in ("step_limit", "output_limit")
    div = run_code(C_HEADER + 'int main() { int a = 0; printf("%d", 5 / a); return 0; }', "c")
    assert div["run"]["error"]["code"] == "div_zero"
    oob = run_code(C_HEADER + 'int main() { int v[3] = {1,2,3}; printf("%d", v[3]); return 0; }', "c")
    assert oob["run"]["error"]["code"] == "out_of_bounds"
    uninit = run_code(C_HEADER + 'int main() { int x; printf("%d", x + 1); return 0; }', "c")
    assert uninit["run"]["error"]["code"] == "uninitialized"


def test_evaluate_checks_behaviour_and_requirements():
    tests = [{"stdin": "5\n", "stdout": "1 2 3 4 5\n"}, {"stdin": "2\n", "stdout": "1 2\n", "hidden": True}]
    requirements = [{"id": "loop", "kind": "loop"}]
    good = (
        C_HEADER
        + 'int main() { int n; scanf("%d", &n); for (int i = 1; i <= n; i++) { printf("%d", i); if (i < n) printf(" "); } printf("\\n"); return 0; }'
    )
    hardcoded = C_HEADER + 'int main() { printf("1 2 3 4 5\\n"); return 0; }'
    r = evaluate(good, "c", tests, requirements)
    assert r["passed"] and r["score"] == 100
    r = evaluate(hardcoded, "c", tests, requirements)
    assert not r["passed"]
    assert r["tests"][1]["hidden"] and "expected" not in r["tests"][1]
    assert r["requirements"] == [{"id": "loop", "passed": False}]
