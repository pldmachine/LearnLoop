# Rozdział 1: JavaScript – fundamenty

[⬅ Plan nauki](../README.md) · [Rozdział 2 →](02-javascript-asynchronicznosc-i-przegladarka.md)

Statusy: ⬜ do omówienia · 🟡 w trakcie · ✅ wyczerpany

## Tematy

| # | Temat | Zakres | Status |
|---|---|---|---|
| 1.1 | [Typy danych](#11-typy-danych) | prymitywy vs referencje, `typeof` (w tym `typeof null`), `null` vs `undefined`, `Symbol`, `BigInt` | ✅ |
| 1.2 | [Porównania i koercja](#12-porównania-i-koercja) | `==` vs `===`, `Object.is`, truthy/falsy, niejawna konwersja typów, `NaN` | ✅ |
| 1.3 | [Operatory nowoczesne](#13-operatory-nowoczesne) | `?.`, `??` vs `\|\|`, `??=`, spread/rest, destrukturyzacja z wartościami domyślnymi | 🟡 |
| 1.4 | [Zmienne i zakres](#14-zmienne-i-zakres) | `var`/`let`/`const`, block vs function scope, hoisting, Temporal Dead Zone | ⬜ |
| 1.5 | [Funkcje](#15-funkcje) | deklaracja vs wyrażenie vs strzałkowa, parametry domyślne, funkcje wyższego rzędu, czyste funkcje | ⬜ |
| 1.6 | [Domknięcia (closures)](#16-domknięcia-closures) | jak działa, lexical scope, klasyczna pętla z `var` + `setTimeout`, zastosowania (memoizacja, fabryki, prywatność) | ⬜ |
| 1.7 | [`this`](#17-this) | 4 zasady wiązania, `this` w strzałkowej, `call`/`apply`/`bind`, utrata kontekstu w callbackach | ⬜ |
| 1.8 | [Obiekty](#18-obiekty) | literały, gettery/settery, `Object.keys/entries/freeze`, kopiowanie płytkie vs głębokie, `structuredClone` | ⬜ |
| 1.9 | [Prototypy i klasy](#19-prototypy-i-klasy) | łańcuch prototypów, `__proto__` vs `prototype`, `class`, `extends`, `super`, pola prywatne `#`, `static` | ⬜ |
| 1.10 | [Tablice](#110-tablice) | `map/filter/reduce/find/some/every`, metody mutujące vs niemutujące (`toSorted`, `toSpliced`, `with`), `Array.from`, `flat` | ⬜ |
| 1.11 | [Kolekcje](#111-kolekcje) | `Map` vs obiekt, `Set`, `WeakMap`/`WeakSet` i garbage collection | ⬜ |
| 1.12 | [Iteratory i generatory](#112-iteratory-i-generatory) | protokół iteracji, `for...of` vs `for...in`, `function*`, `yield` | ⬜ |
| 1.13 | [Obsługa błędów](#113-obsługa-błędów) | `try/catch/finally`, własne klasy błędów, `Error.cause`, błędy w kodzie asynchronicznym | ⬜ |
| 1.14 | [Moduły](#114-moduły) | ES Modules vs CommonJS, named vs default export, import dynamiczny, tree shaking | ⬜ |

---

## 1.1 Typy danych

**Status:** ✅  
**Zakres:** prymitywy vs referencje, `typeof` (w tym `typeof null`), `null` vs `undefined`, `Symbol`, `BigInt`

### Czym jest typ i po co go znać
Każda wartość w JavaScripcie ma typ. Typ mówi, jakiego rodzaju jest to wartość (liczba, tekst, obiekt itd.) i jak zachowuje się przy kopiowaniu, porównywaniu i przekazywaniu do funkcji. JavaScript ma **8 typów**, które dzielą się na dwie grupy: **7 typów prymitywnych** i **1 typ referencyjny**, czyli obiekt.

### Prymitywy
Prymityw to wartość prosta i **niemutowalna**. „Niemutowalna” znaczy, że samej wartości nie da się zmienić. Można najwyżej przypisać do zmiennej inną wartość. Siedem prymitywów to:

1. `string`, czyli tekst, np. `"ala"`
2. `number`, czyli liczba. JavaScript ma jeden typ liczbowy dla liczb całkowitych i ułamków (64-bitowy zmiennoprzecinkowy). Należą do niego też `NaN` i `Infinity`.
3. `bigint`, czyli dowolnie duża liczba całkowita, np. `9007199254740993n`
4. `boolean`, czyli `true` albo `false`
5. `undefined`
6. `null`
7. `symbol`

```js
let s = "ala";
s[0] = "O";       // próba zmiany pierwszej litery
console.log(s);   // "ala"
```
Druga linijka próbuje zmienić pierwszą literę tekstu. Ponieważ string jest niemutowalny, ta operacja po cichu nic nie robi (w trybie strict rzuciłaby błąd). Metody takie jak `toUpperCase()` nie zmieniają tekstu, tylko zwracają **nowy** tekst.

### Referencje (obiekty)
Wszystko, co nie jest prymitywem, jest obiektem: zwykłe obiekty `{}`, tablice, funkcje, `Date`, `Map` i inne. Zmienna nie przechowuje samego obiektu, tylko **referencję**, czyli coś w rodzaju adresu, pod którym obiekt leży w pamięci.

Ta różnica jest najważniejsza w całym temacie, bo decyduje o tym, co się dzieje przy kopiowaniu:

```js
let a = 5;
let b = a;   // kopiujemy wartość 5
b = 10;
console.log(a); // 5

const x = { n: 5 };
const y = x;  // kopiujemy referencję, nie obiekt
y.n = 10;
console.log(x.n); // 10
```
W pierwszej części `b = a` kopiuje samą liczbę. Od tej chwili `a` i `b` są niezależne, więc zmiana `b` nie dotyka `a`. W drugiej części `y = x` kopiuje tylko adres. Obie zmienne wskazują **ten sam** obiekt, więc zmiana przez `y` jest widoczna przez `x`.

Z tego samego powodu porównanie obiektów sprawdza, czy to ten sam obiekt, a nie czy mają tę samą zawartość: `{ n: 1 } === { n: 1 }` daje `false`, bo to dwa różne obiekty pod dwoma adresami. To jest też powód, dla którego w React nie mutuje się stanu: React porównuje referencje, a zmieniony „w miejscu” obiekt ma wciąż ten sam adres.

Pułapka przy funkcjach: JavaScript zawsze przekazuje argumenty **przez wartość**, ale dla obiektu tą wartością jest referencja. Dlatego funkcja może zmienić zawartość przekazanego obiektu (`obj.n = 1` jest widoczne na zewnątrz), ale przypisanie `obj = {}` wewnątrz funkcji nie podmieni obiektu u wywołującego.

### Operator `typeof`
`typeof` zwraca nazwę typu jako tekst:

```js
typeof "a"          // "string"
typeof 1            // "number"
typeof 1n           // "bigint"
typeof true         // "boolean"
typeof undefined    // "undefined"
typeof Symbol()     // "symbol"
typeof {}           // "object"
typeof []           // "object"
typeof function(){} // "function"
typeof null         // "object"  (!)
```
Są tu trzy rzeczy, o które pytają na rozmowach:

- **`typeof null` daje `"object"`.** To błąd z pierwszej wersji języka z 1995 roku. Wartości miały wtedy wewnętrzny znacznik typu, a znacznik obiektu był zerem. `null` był zapisany jako pusty wskaźnik, czyli same zera, więc dostawał znacznik obiektu. Poprawić się tego nie da, bo zepsułoby to istniejące strony. Żeby sprawdzić `null`, piszesz `x === null`.
- **Tablica daje `"object"`.** Tablica jest obiektem. Do jej rozpoznania służy `Array.isArray(x)`.
- **Funkcja daje `"function"`,** chociaż formalnie też jest obiektem. To wyjątek wprowadzony dla wygody.

### `null` vs `undefined`
Oba oznaczają „brak wartości”, ale w innym sensie.

- **`undefined`** znaczy „wartość nie została ustawiona”. Daje go sam język: zmienna zadeklarowana bez przypisania, brakujący argument funkcji, nieistniejąca właściwość obiektu, funkcja bez `return`.
- **`null`** znaczy „celowo pusto”. Język sam go nie daje (poza kilkoma API, np. `document.querySelector`, gdy nic nie znajdzie). Ustawia go programista, żeby powiedzieć „tu świadomie nic nie ma”.

```js
let u;
console.log(u);            // undefined
console.log({}.missing);   // undefined
null == undefined          // true
null === undefined         // false
```
Przy luźnym porównaniu `==` oba są sobie równe i nie są równe niczemu innemu, dlatego `x == null` to popularny skrót na „`x` jest `null` albo `undefined`”. Ścisłe `===` widzi, że to różne typy. Praktyczna różnica: **parametr domyślny** funkcji i domyślna wartość w destrukturyzacji działają tylko dla `undefined`. `null` zostanie przekazany tak, jak jest. W JSON jest tylko `null`. Właściwość z wartością `undefined` znika przy `JSON.stringify`.

### `Symbol`
Symbol to wartość **zawsze unikalna**. Dwa wywołania `Symbol("id")` dają dwa różne symbole, mimo tego samego opisu. Opis służy tylko do debugowania.

```js
const id = Symbol("id");
const user = { name: "Ola", [id]: 123 };
Object.keys(user);    // ["name"]
JSON.stringify(user); // '{"name":"Ola"}'
```
Symbol używany jako klucz nie koliduje z żadnym innym kluczem i nie pojawia się w `Object.keys`, `for...in` ani w JSON. Dzięki temu można dokleić do obiektu „ukrytą” właściwość. Najważniejsze zastosowanie to **symbole wbudowane**, np. `Symbol.iterator`, przez który obiekt mówi językowi, jak go iterować w `for...of` (wrócimy do tego w temacie 1.12). Istnieje też globalny rejestr `Symbol.for("klucz")`, który dla tego samego klucza zwraca ten sam symbol.

### `BigInt`
Typ `number` dokładnie zapisuje liczby całkowite tylko do `Number.MAX_SAFE_INTEGER`, czyli 2⁵³ − 1 (ok. 9 biliardów). Powyżej zaczyna gubić precyzję:

```js
9007199254740992 === 9007199254740993 // true (!)
9007199254740992n === 9007199254740993n // false
```
`BigInt` tworzysz literą `n` na końcu liczby albo funkcją `BigInt("123")`. Zastosowania: duże identyfikatory (np. z baz danych czy Twittera), kryptografia, finanse w najmniejszych jednostkach. Pułapki: nie można mieszać `bigint` z `number` w działaniach (`1n + 1` rzuca `TypeError`), dzielenie obcina ułamek (`5n / 2n` daje `2n`), a `JSON.stringify` nie umie zapisać BigInt i rzuca błąd.

### Pułapki prymitywów: „metody na prymitywie”
Skoro `"ala"` jest prymitywem, a nie obiektem, to skąd `"ala".toUpperCase()`? W momencie wywołania metody JavaScript na chwilę opakowuje prymityw w obiekt (`String`, `Number`, `Boolean`), wywołuje metodę i wyrzuca opakowanie. Dlatego nigdy nie pisze się `new String("a")`: powstaje wtedy prawdziwy obiekt, `typeof` daje `"object"`, a `new Boolean(false)` jest w warunku traktowane jako prawda.

### Jak o tym mówić na rozmowie
„JavaScript ma 7 typów prymitywnych i obiekty. Prymitywy są niemutowalne i kopiowane przez wartość, a obiekty są przekazywane przez referencję, więc dwie zmienne mogą wskazywać ten sam obiekt, a `===` na obiektach porównuje tożsamość, a nie zawartość. `typeof null` zwraca `"object"` przez historyczny błąd, więc `null` sprawdzam przez `=== null`, a tablice przez `Array.isArray`. `undefined` to brak ustawionej wartości, `null` to celowy brak.”

### Dopytane: do czego stosuje się Symbol

Zacznijmy od jednej cechy, z której wynika wszystko inne: **każdy symbol jest jedyny w swoim rodzaju**. Nie da się go przypadkiem podrobić ani powtórzyć, bo nawet dwa symbole o tym samym opisie są różne:

```js
Symbol("id") === Symbol("id") // false
```
Tekst w nawiasie to tylko etykieta widoczna w konsoli. Nie wpływa na tożsamość symbolu.

Z tej jednej cechy biorą się cztery zastosowania. Pierwsze dwa są najważniejsze.

#### 1. Klucz, który na pewno z niczym się nie zderzy
Wyobraź sobie, że piszesz bibliotekę, która dostaje od użytkownika obiekt i chce w nim zapamiętać swoją informację, np. „ten obiekt już przetworzyłam”. Jeśli dopiszesz zwykłą właściwość `obj.processed = true`, ryzykujesz dwie rzeczy. Użytkownik może mieć już własne pole `processed` i je nadpiszesz. Twoje pole pojawi się też w jego `Object.keys`, w pętli `for...in` i w JSON-ie wysyłanym na serwer.

Symbol rozwiązuje oba problemy naraz:

```js
const PROCESSED = Symbol("processed"); // trzymane wewnątrz biblioteki

function process(obj) {
  if (obj[PROCESSED]) return;  // już przetworzony, wychodzimy
  // ... właściwa praca ...
  obj[PROCESSED] = true;       // znacznik pod kluczem-symbolem
}

const user = { name: "Ola", processed: "tak" }; // własne pole użytkownika
process(user);
console.log(user.processed);   // "tak" (nietknięte)
console.log(JSON.stringify(user)); // {"name":"Ola","processed":"tak"}
```
Linijka po linijce: biblioteka tworzy symbol `PROCESSED` i nikomu go nie pokazuje. Funkcja zapisuje znacznik pod tym symbolem. Pole użytkownika `processed` (zwykły tekst) to zupełnie inny klucz, więc nic się nie nadpisuje. Na koniec JSON nie zawiera znacznika, bo symbole jako klucze są pomijane przy serializacji i w `Object.keys`.

Uwaga: to **nie jest** prawdziwa prywatność. Kto chce, dobierze się do symboli przez `Object.getOwnPropertySymbols(obj)`. Symbol chroni przed przypadkowym zderzeniem, a nie przed celowym dostępem. Do prawdziwej prywatności służą pola `#` w klasach (temat 1.9).

#### 2. „Haki” na zachowanie samego języka (well-known symbols)
To najważniejsze zastosowanie w praktyce. JavaScript ma kilka **wbudowanych symboli**, dostępnych jako `Symbol.coś`. Gdy obiekt ma metodę pod takim kluczem, język sam ją wywoła w określonej sytuacji. W ten sposób uczysz swój obiekt działać z wbudowaną składnią.

Najczęstszy przykład to `Symbol.iterator`. Pętla `for...of` i operator spread `...` szukają w obiekcie metody pod tym kluczem:

```js
const range = {
  from: 1,
  to: 3,
  [Symbol.iterator]: function* () {
    for (let i = this.from; i <= this.to; i++) yield i;
  },
};

console.log([...range]); // [1, 2, 3]
```
Zwykły obiekt nie działa z `...` ani z `for...of`. Ten działa, bo ma metodę pod kluczem `Symbol.iterator`. Gwiazdka i `yield` to generator, omówimy go w 1.12. Na teraz wystarczy, że ta metoda „wydaje” kolejne liczby.

Dlaczego twórcy języka użyli tu symbolu, a nie zwykłej nazwy `iterator`? Bo gdy w 2015 roku dodawali tę funkcję, na świecie istniały już miliony obiektów z polem o nazwie `iterator`, które znaczyło coś zupełnie innego. Nowa zwykła nazwa mogłaby nagle zmienić działanie starego kodu. Symbol gwarantował, że żaden istniejący kod nie ma takiego klucza. To jest to samo zastosowanie co w punkcie 1, tylko po stronie autorów języka.

Inne wbudowane symbole, które warto kojarzyć z nazwy: `Symbol.asyncIterator` (dla `for await...of`), `Symbol.toPrimitive` (jak obiekt zamienia się na liczbę lub tekst), `Symbol.toStringTag` (co pokaże `Object.prototype.toString`).

#### 3. Unikalne stałe zamiast „magicznych tekstów”
Czasem potrzebujesz wartości, która oznacza stan i nie może być pomylona z danymi:

```js
const LOADING = Symbol("loading");
let data = LOADING;
// ...
if (data === LOADING) showSpinner();
```
Gdyby `LOADING` było tekstem `"loading"`, serwer mógłby przypadkiem zwrócić dokładnie taki tekst jako dane i warunek dałby zły wynik. Symbolu żadne dane z zewnątrz nie podrobią.

#### 4. Ciekawostka na rozmowę: React i `$$typeof`
Każdy element Reacta (to, co powstaje z JSX) ma pole `$$typeof: Symbol.for("react.element")`. React renderuje obiekt jako element tylko wtedy, gdy ma to pole. Po co? Ochrona przed XSS: jeśli atakujący wstrzyknie do danych z serwera obiekt udający element Reacta, to przyjdzie on jako JSON, a **JSON nie potrafi zawierać symbolu**. Taki podrobiony obiekt nie będzie miał prawdziwego `$$typeof` i React go odrzuci.

`Symbol.for("klucz")` działa nieco inaczej niż `Symbol()`: zagląda do globalnego rejestru i dla tego samego klucza zawsze zwraca ten sam symbol. React go używa, żeby kilka kopii biblioteki na jednej stronie rozpoznawało nawzajem swoje elementy.

#### Jednym zdaniem na rozmowę
„Symbol to gwarantowanie unikalna wartość prymitywna. Używa się go głównie jako klucza właściwości, który nie zderzy się z innymi kluczami i nie pojawi się w `Object.keys` ani w JSON, oraz przez wbudowane symbole, takie jak `Symbol.iterator`, żeby podpiąć własny obiekt pod mechanizmy języka, np. `for...of`.”

### Dopytane: czym symbol jest pod spodem (liczba? hash?)

Ani jedno, ani drugie, przynajmniej nie w sensie, który da się „zobaczyć” z poziomu JavaScriptu. Rozbijmy to na dwie warstwy.

#### Co mówi specyfikacja
Specyfikacja języka (ECMAScript) celowo **nie mówi**, z czego symbol jest zrobiony. Definiuje go tylko przez zachowanie: symbol to wartość, która jest równa wyłącznie samej sobie i ma opcjonalny opis. Każdy silnik może to zrealizować po swojemu.

#### Jak to robi silnik, np. V8 (Chrome, Node.js)
W V8 symbol jest **małym obiektem w pamięci silnika** (nie mylić z obiektem JavaScriptu). Ten wewnętrzny obiekt przechowuje kilka rzeczy:

- **opis**, czyli tekst podany w `Symbol("id")`,
- **hash**, czyli liczbę losowaną przy tworzeniu symbolu,
- kilka flag, np. czy symbol jest prywatny dla silnika.

Najważniejsze jest to, skąd bierze się unikalność. Każde wywołanie `Symbol()` tworzy w pamięci **nowy** taki obiekt pod nowym adresem. Porównanie `a === b` sprawdza po prostu, czy to ten sam adres. Działa to dokładnie tak samo jak `{} === {}` dające `false`: dwa osobne „pudełka” w pamięci są różne, nawet jeśli mają taką samą zawartość. Unikalność wynika więc z **tożsamości w pamięci**, a nie z liczby czy hasha.

Do czego zatem służy ten hash? Obiekt w JavaScripcie to w dużym uproszczeniu tablica „klucz → wartość”. Żeby szybko znaleźć klucz, silnik potrzebuje dla niego liczby (hasha), według której układa klucze w tablicy. Dla tekstowego klucza `"name"` hash liczy się z liter. Symbol nie ma liter, które by go wyróżniały, więc dostaje losowy hash przy narodzinach. To jest tylko szczegół wydajnościowy przy wyszukiwaniu kluczy, a nie „wartość” symbolu. Dwa symbole mogłyby teoretycznie wylosować ten sam hash i nadal byłyby różne, bo silnik po dopasowaniu hasha porównuje jeszcze adresy.

#### Czego się z tego nie wyciągnie
Z poziomu JavaScriptu nie ma dostępu ani do adresu, ani do hasha. Język wręcz pilnuje, żeby symbolu nie dało się przypadkiem zamienić na coś innego:

```js
const s = Symbol("id");
String(s);      // "Symbol(id)"  (jawna zamiana na tekst działa)
s.description;  // "id"
`${s}`;         // TypeError     (niejawna zamiana na tekst jest zabroniona)
Number(s);      // TypeError     (na liczbę w ogóle się nie da)
```
Pierwsza i druga linijka pokazują, że da się odczytać tylko opis. Trzecia rzuca błąd, bo wklejenie symbolu w tekst prawie zawsze oznacza pomyłkę programisty, więc język woli głośno zaprotestować. Czwarta pokazuje, że symbol nie ma żadnej wartości liczbowej, którą można by poznać.

#### Model myślowy
Najprościej myśleć o symbolu jak o **pustym obiekcie z etykietą, który zachowuje się jak prymityw**: unikalny jak `{}`, ale niemutowalny, z `typeof` równym `"symbol"` i bez właściwości, które można zmieniać.

Ciekawostka, która to potwierdza: od ES2023 zwykły symbol (z `Symbol()`, nie z `Symbol.for()`) może być kluczem w `WeakMap`, czyli tam, gdzie wcześniej wolno było używać tylko obiektów. Wolno, bo tak jak obiekt jest unikalny i nie da się go odtworzyć z niczego innego. Symbol z `Symbol.for("x")` nie może, bo każdy może go „odtworzyć”, wołając `Symbol.for("x")` ponownie.

Na rozmowie wystarczy: „Specyfikacja nie określa reprezentacji. W praktyce silnik trzyma symbol jako wewnętrzny obiekt, a unikalność wynika z tożsamości tego obiektu, nie z żadnej liczby, którą można by odczytać.”

[↑ do listy tematów](#tematy)

## 1.2 Porównania i koercja

**Status:** ✅  
**Zakres:** `==` vs `===`, `Object.is`, truthy/falsy, niejawna konwersja typów, `NaN`

### Czym jest koercja
**Koercja** to zamiana wartości jednego typu na inny, np. tekstu `"5"` na liczbę `5`. Bywa dwojaka:

- **jawna**, gdy sam o nią prosisz: `Number("5")`, `String(5)`, `Boolean(x)`,
- **niejawna**, gdy język robi ją sam, bo operator dostał typy, które do siebie nie pasują: `"5" * 2` daje `10`.

Prawie wszystkie „dziwności” JavaScriptu, które pojawiają się na rozmowach, to skutek koercji niejawnej. Są tylko trzy kierunki zamiany: **na boolean**, **na liczbę** i **na tekst**. Omówię je po kolei, a potem pokażę, jak korzystają z nich porównania.

### Zamiana na boolean: truthy i falsy
Gdy wartość trafia do miejsca, gdzie potrzebna jest prawda lub fałsz (`if`, `while`, `!`, `&&`, `||`, operator `? :`), JavaScript zamienia ją na boolean. Wartości, które zamieniają się na `false`, nazywamy **falsy**. Jest ich dokładnie osiem i warto znać je na pamięć:

```
false   0   -0   0n   ""   null   undefined   NaN
```
**Wszystko inne** jest **truthy**, czyli zamienia się na `true`. Pułapki są w tym, co intuicyjnie wygląda na „puste”, a jednak jest truthy:

```js
Boolean("0")     // true  (niepusty tekst)
Boolean("false") // true  (niepusty tekst)
Boolean(" ")     // true  (spacja to też znak)
Boolean([])      // true  (każdy obiekt jest truthy)
Boolean({})      // true
```
Pustą tablicę sprawdza się przez `arr.length === 0`, a nie przez `if (!arr)`.

Pułapka typowo Reactowa: `{count && <Badge />}`. Operator `&&` nie zwraca booleana, tylko **jedną ze swoich stron**: jeśli lewa jest falsy, zwraca lewą. Gdy `count` wynosi `0`, wyrażenie zwraca `0`, a React renderuje liczbę, więc na ekranie pojawia się zero. Bezpiecznie jest pisać `{count > 0 && <Badge />}`.

### Zamiana na liczbę
Dzieje się przy operatorach matematycznych `-`, `*`, `/`, `%`, przy jednoargumentowym `+x` i przy porównaniach `<`, `>`. Reguły warto zobaczyć na przykładach:

```js
Number("42")      // 42
Number("  42  ")  // 42   (białe znaki na brzegach są ignorowane)
Number("")        // 0    (!)
Number("42px")    // NaN  (cały tekst musi być liczbą)
Number(true)      // 1
Number(false)     // 0
Number(null)      // 0    (!)
Number(undefined) // NaN  (!)
Number([])        // 0
Number([7])       // 7
Number([1, 2])    // NaN
```
Najczęściej zaskakują trzy z nich. Pusty tekst daje `0`, a nie `NaN`. `null` daje `0`, a `undefined` daje `NaN`, choć oba znaczą „brak wartości”. Tablice zamieniają się najpierw na tekst (`[]` na `""`, `[7]` na `"7"`), a dopiero ten tekst na liczbę, stąd takie wyniki. Jeśli chcesz z tekstu `"42px"` wyciągnąć liczbę z początku, służy do tego `parseInt("42px", 10)` albo `parseFloat`, które czytają tekst do pierwszego nieliczbowego znaku.

### Zamiana na tekst i podwójna natura `+`
Operator `+` robi dwie różne rzeczy: dodaje liczby i skleja teksty. Reguła brzmi: **jeśli po zamianie obiektów na prymitywy którakolwiek strona jest tekstem, `+` skleja**. W przeciwnym razie dodaje. Pozostałe operatory matematyczne zawsze liczą.

```js
"5" + 2    // "52"  (jest tekst, więc sklejanie)
"5" - 2    // 3     (minus zawsze liczy)
"5" * "2"  // 10
1 + 2 + "3" // "33"  (najpierw 1+2=3, potem 3+"3")
"1" + 2 + 3 // "123" (od lewej: "12", potem "123")
true + 1   // 2     (brak tekstu, true zamienia się na 1)
```

Obiekty przed taką operacją są zamieniane na prymityw. Silnik woła wtedy metodę `valueOf()`, a jeśli ta nie zwróci prymitywu, to `toString()`. Dla tablic `toString` łączy elementy przecinkami, a dla zwykłego obiektu zwraca `"[object Object]"`. Stąd klasyki:

```js
[] + []   // ""                 ("" + "")
[] + {}   // "[object Object]"  ("" + "[object Object]")
[1,2] + 3 // "1,23"
```

### `===`, czyli porównanie ścisłe
`===` **nigdy nie robi koercji**. Jeśli typy są różne, wynik to od razu `false`. Jeśli takie same, porównuje wartości (a dla obiektów referencje, jak w 1.1). Ma dwa wyjątki od „zdrowego rozsądku”:

```js
NaN === NaN // false
0 === -0    // true
```
Oba wynikają ze standardu liczb zmiennoprzecinkowych IEEE 754, z którego korzysta JavaScript, a nie z decyzji samego języka.

### `==`, czyli porównanie luźne
`==` przed porównaniem **sprowadza obie strony do wspólnego typu**. Algorytm w uproszczeniu wygląda tak, krok po kroku:

1. Jeśli typy są takie same, działa jak `===`.
2. `null` i `undefined` są równe sobie nawzajem i **niczemu innemu**.
3. Jeśli jedna strona jest booleanem, zamień ją na liczbę (`true` na `1`, `false` na `0`) i porównuj dalej.
4. Liczba i tekst: zamień tekst na liczbę.
5. Obiekt i prymityw: zamień obiekt na prymityw (`valueOf`/`toString`) i porównuj dalej.

Teraz przykłady, które da się przejść tymi krokami:

```js
"1" == 1        // true:  krok 4, "1" staje się 1
"0" == false    // true:  krok 3, false to 0; krok 4, "0" to 0
"" == 0         // true:  "" staje się 0
[] == false     // true:  false to 0; [] to "" ; "" to 0
null == 0       // false: krok 2, null równa się tylko undefined
null == undefined // true
```
Najsłynniejszy przykład: `[] == ![]` daje `true`. Najpierw liczy się prawa strona: `[]` jest truthy, więc `![]` to `false`. Zostaje `[] == false`, a to, jak wyżej, daje `true`.

Pułapka pokrewna: porównania `<`, `>`, `<=`, `>=` **nie** mają reguły z kroku 2, tylko zamieniają `null` na `0`. Dlatego `null == 0` to `false`, ale `null >= 0` to `true`.

Praktyczna zasada: zawsze używaj `===`. Jedyny powszechnie akceptowany wyjątek to `x == null`, które jest krótkim i czytelnym sprawdzeniem „`null` albo `undefined`”.

### `Object.is`
To trzeci sposób porównania. Działa jak `===`, ale poprawia dwa wyjątki:

```js
Object.is(NaN, NaN) // true
Object.is(0, -0)    // false
```
Na rozmowie warto wiedzieć, że **React używa `Object.is`**: przy `setState` sprawdza, czy nowa wartość różni się od starej (jeśli nie, pomija re-render), a w tablicy zależności `useEffect`/`useMemo` porównuje każdy element tym właśnie algorytmem. Dlatego nowy obiekt `{}` w zależnościach uruchamia efekt za każdym razem, nawet jeśli zawiera to samo.

### `NaN`
`NaN` znaczy „Not a Number”, ale jego `typeof` to `"number"`. To wartość liczbowa oznaczająca „wynik działania, które nie ma sensu liczbowego”, np. `0 / 0`, `Math.sqrt(-1)`, `Number("abc")`. Trzy cechy:

- **Nie równa się niczemu, nawet sobie.** Dlatego nie sprawdzisz go przez `x === NaN`.
- **Zaraża:** każde działanie z `NaN` daje `NaN` (`NaN + 1`, `NaN * 0`).
- **Do sprawdzania są dwie funkcje i różnią się istotnie:**

```js
isNaN("abc")        // true  (najpierw zamienia na liczbę, "abc" staje się NaN)
Number.isNaN("abc") // false ("abc" to tekst, a nie wartość NaN)
Number.isNaN(NaN)   // true
```
Globalne `isNaN` robi koercję, więc odpowiada na pytanie „czy to się da zamienić na liczbę”. `Number.isNaN` odpowiada na pytanie „czy to jest dokładnie wartość `NaN`” i to jego należy używać.

Ciekawostka: `[NaN].includes(NaN)` daje `true`, a `[NaN].indexOf(NaN)` daje `-1`. `indexOf` porównuje przez `===`, a `includes` przez algorytm, który traktuje `NaN` jako równe sobie.

### Jak o tym mówić na rozmowie
„`===` porównuje bez konwersji typów, `==` najpierw sprowadza wartości do wspólnego typu według dość zawiłych reguł, dlatego używam `===`, a `== null` tylko do sprawdzenia `null` lub `undefined` naraz. Wartości falsy to `false`, `0`, `-0`, `0n`, pusty string, `null`, `undefined` i `NaN`, wszystko inne jest truthy, łącznie z `[]` i `"0"`. `Object.is` różni się od `===` tylko dla `NaN` i `-0`, i tego algorytmu używa React do porównywania stanu i zależności. `NaN` sprawdzam przez `Number.isNaN`, bo nie jest równy samemu sobie.”

[↑ do listy tematów](#tematy)

## 1.3 Operatory nowoczesne

**Status:** 🟡  
**Zakres:** `?.`, `??` vs `||`, `??=`, spread/rest, destrukturyzacja z wartościami domyślnymi

### Po co te operatory
Wszystkie operatory z tego tematu weszły do języka między 2015 a 2021 rokiem. Nie robią niczego, czego nie dałoby się zapisać wcześniej, ale skracają typowy, powtarzalny kod: sprawdzanie, czy coś istnieje, ustawianie wartości domyślnych, kopiowanie i rozpakowywanie obiektów oraz tablic. W kodzie Reacta pojawiają się w niemal każdym pliku, dlatego warto znać ich dokładne zachowanie, a nie tylko „mniej więcej”.

### Optional chaining `?.`
Problem, który rozwiązuje: chcesz odczytać `user.address.city`, ale `address` może nie istnieć. Odczyt właściwości z `undefined` rzuca błąd `TypeError: Cannot read properties of undefined`. Kiedyś trzeba było pisać:

```js
const city = user && user.address && user.address.city;
```

Operator `?.` robi to samo krócej. Działa tak: **jeśli wartość po lewej stronie to `null` albo `undefined`, całe wyrażenie natychmiast kończy się wynikiem `undefined`** zamiast rzucać błąd. W przeciwnym razie odczyt idzie dalej normalnie.

```js
const user = { name: "Ola" };
user.address?.city;      // undefined (address nie istnieje, więc stop)
user.address.city;       // TypeError
```

Operator ma trzy formy, dla trzech rodzajów dostępu:

```js
obj?.prop        // odczyt właściwości
obj?.[key]       // odczyt właściwości o nazwie w zmiennej
fn?.()           // wywołanie funkcji, jeśli istnieje
```

Ostatnia forma przydaje się przy opcjonalnych callbackach, np. w komponencie: `props.onClose?.()` wywoła funkcję tylko wtedy, gdy rodzic ją przekazał.

Dwie rzeczy, o które pytają:

- **Skracanie całego łańcucha (short-circuit).** W `a?.b.c.d`, jeśli `a` jest `undefined`, to nie liczy się już nic dalej, łącznie z `.c.d`. Nie trzeba pisać `?.` przy każdym kroku, tylko tam, gdzie wartość naprawdę może nie istnieć.
- **Reaguje tylko na `null` i `undefined`.** Dla `0`, `""` czy `false` odczyt idzie dalej (np. `""?.length` daje `0`).

Pułapka: nie nadużywaj `?.`. Jeśli wartość *powinna* istnieć, a jej nie ma, to jest błąd w danych i lepiej, żeby aplikacja głośno o tym powiedziała, niż żeby po cichu wyświetliła pusty ekran. Nie można też użyć `?.` po lewej stronie przypisania: `user?.name = "x"` to błąd składni.

### Nullish coalescing `??` kontra `||`
Oba operatory służą do ustawiania wartości domyślnej, ale różnią się tym, **co uznają za „brak wartości”**.

- `a || b` zwraca `b`, gdy `a` jest **falsy** (pamiętasz z 1.2: `false`, `0`, `-0`, `0n`, `""`, `null`, `undefined`, `NaN`).
- `a ?? b` zwraca `b` tylko wtedy, gdy `a` jest **`null` albo `undefined`** (takie wartości nazywa się po angielsku *nullish*, stąd nazwa operatora).

Różnica wychodzi na wartościach, które są poprawne, ale falsy:

```js
const settings = { volume: 0, title: "" };

settings.volume || 50;  // 50  (0 jest falsy, więc wzięto domyślną)
settings.volume ?? 50;  // 0   (0 to poprawna wartość, nie brak)

settings.title || "Bez tytułu"; // "Bez tytułu"
settings.title ?? "Bez tytułu"; // ""
```

Pierwsza para pokazuje klasyczny błąd: użytkownik ustawił głośność na zero, a `||` uznał to za brak i podstawił 50. `??` poprawnie zostawia zero. Praktyczna zasada: do wartości domyślnych używaj `??`. `||` zostaw na sytuacje, gdy naprawdę chcesz zastąpić każdą falsy wartość, np. pusty tekst z formularza.

Częste połączenie z poprzednim operatorem: `user?.address?.city ?? "nieznane"`.

Pułapka składniowa: `??` nie można mieszać z `||` ani `&&` bez nawiasów. `a || b ?? c` to błąd składni. Twórcy języka celowo tego zabronili, bo kolejność działań byłaby niejasna. Trzeba napisać `(a || b) ?? c`.

### Operatory przypisania logicznego: `??=`, `||=`, `&&=`
To skróty, które łączą powyższe operatory z przypisaniem:

```js
a ??= b;  // przypisz b do a, tylko jeśli a jest null lub undefined
a ||= b;  // przypisz b do a, tylko jeśli a jest falsy
a &&= b;  // przypisz b do a, tylko jeśli a jest truthy
```

Przykład z życia, czyli leniwa inicjalizacja (utworzenie czegoś dopiero wtedy, gdy jest potrzebne):

```js
const cache = {};
function getList(key) {
  cache[key] ??= [];   // utwórz pustą tablicę tylko za pierwszym razem
  return cache[key];
}
```

Za pierwszym wywołaniem `cache[key]` jest `undefined`, więc przypisuje się `[]`. Za kolejnymi wartość już istnieje, więc nic się nie dzieje i zwracana jest ta sama tablica.

Szczegół na rozmowę: `a ??= b` to **nie** dokładnie to samo co `a = a ?? b`. Wersja z `??=` w ogóle nie wykonuje przypisania, jeśli wartość już jest. Ma to znaczenie, gdy `a` to właściwość z setterem albo zamrożony obiekt: `a = a ?? b` zawsze coś przypisuje, a `??=` nie.

### Spread i rest, czyli te same trzy kropki w dwóch rolach
Zapis `...` oznacza dwie przeciwne operacje, zależnie od miejsca, w którym stoi:

- **spread** („rozsmarowanie”) **rozpakowuje** tablicę lub obiekt na pojedyncze elementy,
- **rest** („reszta”) **zbiera** pojedyncze elementy w tablicę lub obiekt.

Prosta reguła: jeśli `...` stoi tam, gdzie **tworzysz** wartość (w literale `[]`, `{}` albo w wywołaniu funkcji), to spread. Jeśli stoi tam, gdzie **odbierasz** wartość (w parametrach funkcji albo po lewej stronie destrukturyzacji), to rest.

**Spread w tablicach i wywołaniach:**

```js
const a = [1, 2];
const b = [...a, 3];        // [1, 2, 3]
Math.max(...a);             // 2, czyli Math.max(1, 2)
[..."ala"];                 // ["a", "l", "a"]
```

Spread tablicowy działa na wszystkim, co jest **iterowalne** (ma `Symbol.iterator` z tematu 1.1), więc także na tekstach, `Set` i `Map`. Stąd popularny sposób usuwania duplikatów: `[...new Set(arr)]`.

**Spread w obiektach:**

```js
const base = { theme: "dark", lang: "pl" };
const user = { ...base, lang: "en" };  // { theme: "dark", lang: "en" }
```

Właściwości są kopiowane po kolei, od lewej. Gdy klucz się powtarza, **wygrywa późniejszy**. Dlatego kolejność ma znaczenie: `{ lang: "en", ...base }` dałoby `lang: "pl"`. To jest podstawowy sposób aktualizacji stanu w React: `setUser({ ...user, name: "Ola" })` tworzy nowy obiekt z jedną zmienioną właściwością.

Dwie ważne pułapki spreadu:

- **Kopia jest płytka.** Kopiowany jest tylko pierwszy poziom. Zagnieżdżone obiekty są kopiowane przez referencję, więc nowy i stary obiekt dzielą je ze sobą:

```js
const a = { settings: { dark: true } };
const b = { ...a };
b.settings.dark = false;
console.log(a.settings.dark); // false (!)
```

  `b` to nowy obiekt, ale `b.settings` i `a.settings` wskazują ten sam obiekt wewnętrzny (pamiętasz referencje z 1.1). Przy zagnieżdżonym stanie w React trzeba rozpakowywać każdy poziom osobno: `{ ...a, settings: { ...a.settings, dark: false } }`. Kopiowanie głębokie omówimy w 1.8.
- **Spread obiektu kopiuje tylko własne, wyliczalne właściwości.** Gubi prototyp (np. metody klasy), gettery zamienia na zwykłe wartości. Spread instancji klasy daje zwykły obiekt.

**Rest w parametrach funkcji:**

```js
function sum(first, ...others) {
  // first = 1, others = [2, 3, 4]
  return others.reduce((acc, n) => acc + n, first);
}
sum(1, 2, 3, 4); // 10
```

`...others` zbiera wszystkie pozostałe argumenty w prawdziwą tablicę. Rest musi być **ostatnim** parametrem, bo zbiera „wszystko, co zostało”. To nowoczesny zamiennik starego obiektu `arguments`, który nie był prawdziwą tablicą i nie działa w funkcjach strzałkowych.

### Destrukturyzacja
**Destrukturyzacja** to wyciąganie wartości z tablicy lub obiektu do osobnych zmiennych jednym zapisem.

**Z obiektu** wyciąga się po nazwie klucza:

```js
const user = { name: "Ola", age: 30, city: "Kraków" };
const { name, age } = user;          // name = "Ola", age = 30
const { name: userName } = user;     // zmiana nazwy: userName = "Ola"
const { name, ...rest } = user;      // rest = { age: 30, city: "Kraków" }
```

Druga linijka pokazuje zmianę nazwy: przed dwukropkiem jest klucz w obiekcie, po dwukropku nazwa nowej zmiennej. Trzecia łączy destrukturyzację z rest: to, czego nie wymieniono, trafia do nowego obiektu `rest`. To częsty wzorzec w komponentach React do „odsiania” własnych propsów i przekazania reszty dalej: `function Button({ variant, ...props }) { return <button {...props} /> }`.

**Z tablicy** wyciąga się po pozycji:

```js
const [first, second] = [10, 20, 30];  // first = 10, second = 20
const [, , third] = [10, 20, 30];      // pominięcie: third = 30
const [head, ...tail] = [10, 20, 30];  // head = 10, tail = [20, 30]
[a, b] = [b, a];                       // zamiana wartości dwóch zmiennych
```

Destrukturyzacja tablicowa to dokładnie to, co robisz przy `const [count, setCount] = useState(0)`. `useState` zwraca tablicę dwóch elementów, a ty nadajesz im własne nazwy. Właśnie dlatego hook zwraca tablicę, a nie obiekt: przy obiekcie musiałbyś za każdym razem zmieniać nazwy przez dwukropek.

**Zagnieżdżona destrukturyzacja:**

```js
const { address: { city } } = { address: { city: "Gdańsk" } };
// city = "Gdańsk"; uwaga: zmienna address NIE powstaje
```

### Wartości domyślne w destrukturyzacji
Każdej wyciąganej zmiennej można dać wartość domyślną przez `=`:

```js
const { theme = "light", size = 12 } = { size: 0 };
// theme = "light", size = 0
```

Najważniejsza reguła tego tematu: **wartość domyślna działa tylko dla `undefined`**, czyli tak jak `??`, ale jeszcze węziej, bo nawet `null` jej nie uruchamia:

```js
const { a = 1 } = { a: undefined }; // a = 1
const { a = 1 } = { a: null };      // a = null (!)
const { a = 1 } = { a: 0 };         // a = 0
```

To częste źródło błędów przy danych z API, które zwracają `null` dla brakujących pól. Jeśli backend daje `null`, domyślna wartość z destrukturyzacji nie zadziała i trzeba użyć `??`. To samo dotyczy parametrów domyślnych funkcji: `function f(x = 5)` przy wywołaniu `f(null)` dostaje `null`.

Wzorzec warty zapamiętania, czyli destrukturyzacja w parametrach z domyślnym całym obiektem:

```js
function createUser({ name = "Anonim", role = "user" } = {}) {
  return { name, role };
}
createUser();               // { name: "Anonim", role: "user" }
createUser({ role: "admin" }); // { name: "Anonim", role: "admin" }
```

Na końcu parametru stoi `= {}`. Bez niego wywołanie `createUser()` bez argumentów rzuciłoby błąd, bo JavaScript próbowałby wyciągnąć `name` z `undefined`. Dzięki `= {}` brakujący argument zamienia się na pusty obiekt, a potem działają domyślne wartości poszczególnych pól. Tak samo wyglądają domyślne propsy w komponentach funkcyjnych React: `function Avatar({ size = 40 })`.

### Jak o tym mówić na rozmowie
„`?.` przerywa odczyt i zwraca `undefined`, jeśli po lewej jest `null` lub `undefined`, i skraca cały łańcuch. `??` podstawia wartość domyślną tylko dla `null` i `undefined`, w odróżnieniu od `||`, który reaguje na każdą wartość falsy, więc nie gubi zera ani pustego stringa. Trzy kropki to spread, gdy rozpakowuję w literale lub wywołaniu, i rest, gdy zbieram w parametrach lub destrukturyzacji. Spread robi płytką kopię, więc zagnieżdżony stan w React trzeba kopiować poziom po poziomie. Wartości domyślne w destrukturyzacji i parametrach działają tylko dla `undefined`, a nie dla `null`.”

[↑ do listy tematów](#tematy)

## 1.4 Zmienne i zakres

**Status:** ⬜  
**Zakres:** `var`/`let`/`const`, block vs function scope, hoisting, Temporal Dead Zone

_Temat jeszcze nieomówiony. Treść pojawi się tu po omówieniu._

[↑ do listy tematów](#tematy)

## 1.5 Funkcje

**Status:** ⬜  
**Zakres:** deklaracja vs wyrażenie vs strzałkowa, parametry domyślne, funkcje wyższego rzędu, czyste funkcje

_Temat jeszcze nieomówiony. Treść pojawi się tu po omówieniu._

[↑ do listy tematów](#tematy)

## 1.6 Domknięcia (closures)

**Status:** ⬜  
**Zakres:** jak działa, lexical scope, klasyczna pętla z `var` + `setTimeout`, zastosowania (memoizacja, fabryki, prywatność)

_Temat jeszcze nieomówiony. Treść pojawi się tu po omówieniu._

[↑ do listy tematów](#tematy)

## 1.7 `this`

**Status:** ⬜  
**Zakres:** 4 zasady wiązania, `this` w strzałkowej, `call`/`apply`/`bind`, utrata kontekstu w callbackach

_Temat jeszcze nieomówiony. Treść pojawi się tu po omówieniu._

[↑ do listy tematów](#tematy)

## 1.8 Obiekty

**Status:** ⬜  
**Zakres:** literały, gettery/settery, `Object.keys/entries/freeze`, kopiowanie płytkie vs głębokie, `structuredClone`

_Temat jeszcze nieomówiony. Treść pojawi się tu po omówieniu._

[↑ do listy tematów](#tematy)

## 1.9 Prototypy i klasy

**Status:** ⬜  
**Zakres:** łańcuch prototypów, `__proto__` vs `prototype`, `class`, `extends`, `super`, pola prywatne `#`, `static`

_Temat jeszcze nieomówiony. Treść pojawi się tu po omówieniu._

[↑ do listy tematów](#tematy)

## 1.10 Tablice

**Status:** ⬜  
**Zakres:** `map/filter/reduce/find/some/every`, metody mutujące vs niemutujące (`toSorted`, `toSpliced`, `with`), `Array.from`, `flat`

_Temat jeszcze nieomówiony. Treść pojawi się tu po omówieniu._

[↑ do listy tematów](#tematy)

## 1.11 Kolekcje

**Status:** ⬜  
**Zakres:** `Map` vs obiekt, `Set`, `WeakMap`/`WeakSet` i garbage collection

_Temat jeszcze nieomówiony. Treść pojawi się tu po omówieniu._

[↑ do listy tematów](#tematy)

## 1.12 Iteratory i generatory

**Status:** ⬜  
**Zakres:** protokół iteracji, `for...of` vs `for...in`, `function*`, `yield`

_Temat jeszcze nieomówiony. Treść pojawi się tu po omówieniu._

[↑ do listy tematów](#tematy)

## 1.13 Obsługa błędów

**Status:** ⬜  
**Zakres:** `try/catch/finally`, własne klasy błędów, `Error.cause`, błędy w kodzie asynchronicznym

_Temat jeszcze nieomówiony. Treść pojawi się tu po omówieniu._

[↑ do listy tematów](#tematy)

## 1.14 Moduły

**Status:** ⬜  
**Zakres:** ES Modules vs CommonJS, named vs default export, import dynamiczny, tree shaking

_Temat jeszcze nieomówiony. Treść pojawi się tu po omówieniu._

[↑ do listy tematów](#tematy)
