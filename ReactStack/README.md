# ⚛️ Powtórka przed rekrutacją: JavaScript, TypeScript, React, TanStack Query, Zod, React Router

> Uporządkowana lista tematów do odświeżenia wiedzy przed rozmowami rekrutacyjnymi.
> Dla programisty, który zna te technologie, ale część rzeczy wypadła z pamięci. Podstawy są w planie celowo: na rozmowie najłatwiej potknąć się właśnie na prostym pytaniu.

**Ostatnia aktualizacja:** 2026-12-03
**Status planu:** ▶️ w trakcie

---

## ✍️ Styl tłumaczenia

Każdy temat tłumaczę prosto, jak w dobrej książce do nauki programowania:

- **Bez skrótów myślowych.** Każdy krok rozumowania jest zapisany, nic nie trzeba się domyślać.
- **Pełne zdania.** Bez strzałek, haseł i niedopowiedzeń zamiast wyjaśnień.
- **Pojęcia wyjaśnione przy pierwszym użyciu.** Jeśli pada nowe słowo (np. „microtask”), od razu mówię, co znaczy.
- **Od ogółu do szczegółu.** Najpierw czym to jest i po co istnieje, potem jak działa, na końcu przykład i pułapki.
- **Krótkie przykłady kodu z komentarzem.** Pod każdym przykładem opisuję, co się dzieje linijka po linijce i dlaczego wynik jest taki, a nie inny.
- **Jedna rzecz naraz.** Nie mieszam kilku nowych pojęć w jednym akapicie.

Jeśli coś mimo to brzmi niejasno, napisz `prościej`, a wyjaśnię to jeszcze raz, inaczej i wolniej.

## 🔁 Jak pracujemy

1. Biorę kolejny temat z listy i tłumaczę go: definicja, jak to działa pod spodem, przykład kodu, typowe pułapki i jak o tym mówić na rozmowie.
2. Ty dopytujesz o wszystko, co niejasne. Ja doprecyzowuję, daję kolejne przykłady albo pytanie kontrolne.
3. Gdy uznasz, że temat jest wyczerpany, oznaczam go jako ✅ i przechodzimy dalej.

| Komenda | Co się dzieje |
|---|---|
| `dalej` | następny temat z listy |
| `temat 3.4` | przeskok do konkretnego tematu |
| `wyczerpane` | zamykam temat (✅) i przechodzę do kolejnego |
| `prościej` | wyjaśniam bieżący fragment jeszcze raz, prościej i z innym przykładem |
| `pytanie kontrolne` | zadaję pytanie z bieżącego tematu w stylu rekrutera |
| `co wypisze` | zagadka z kodem z bieżącego tematu |
| `powtórka 2` | szybkie pytania z całej części 2 |
| `postęp` | ile tematów zamkniętych, gdzie jesteśmy |

Statusy: ⬜ do omówienia · 🟡 w trakcie · ✅ wyczerpany

---

## 📊 Postęp
```
[░░░░░░░░░░░░░░░░░░░░] 2 / 82 tematów
```
Aktualny temat: 1.3 Operatory nowoczesne

---

## 📚 Rozdziały

1. [JavaScript – fundamenty](rozdzialy/01-javascript-fundamenty.md) (14 tematów)
2. [JavaScript – asynchroniczność i przeglądarka](rozdzialy/02-javascript-asynchronicznosc-i-przegladarka.md) (9 tematów)
3. [TypeScript](rozdzialy/03-typescript.md) (12 tematów)
4. [React – podstawy i model działania](rozdzialy/04-react-podstawy-i-model-dzialania.md) (8 tematów)
5. [React – hooki, wydajność i nowoczesne wzorce](rozdzialy/05-react-hooki-wydajnosc-i-wzorce.md) (13 tematów)
6. [Zod](rozdzialy/06-zod.md) (5 tematów)
7. [React Router](rozdzialy/07-react-router.md) (5 tematów)
8. [TanStack Query](rozdzialy/08-tanstack-query.md) (6 tematów)
9. [Testowanie i jakość](rozdzialy/09-testowanie-i-jakosc.md) (6 tematów)
10. [Rozmowa rekrutacyjna – finał](rozdzialy/10-rozmowa-rekrutacyjna-final.md) (4 tematów)

---

## 1. [JavaScript – fundamenty](rozdzialy/01-javascript-fundamenty.md)

| # | Temat | Zakres | Status |
|---|---|---|---|
| 1.1 | [Typy danych](rozdzialy/01-javascript-fundamenty.md#11-typy-danych) | prymitywy vs referencje, `typeof` (w tym `typeof null`), `null` vs `undefined`, `Symbol`, `BigInt` | ✅ |
| 1.2 | [Porównania i koercja](rozdzialy/01-javascript-fundamenty.md#12-porównania-i-koercja) | `==` vs `===`, `Object.is`, truthy/falsy, niejawna konwersja typów, `NaN` | ✅ |
| 1.3 | [Operatory nowoczesne](rozdzialy/01-javascript-fundamenty.md#13-operatory-nowoczesne) | `?.`, `??` vs `\|\|`, `??=`, spread/rest, destrukturyzacja z wartościami domyślnymi | 🟡 |
| 1.4 | [Zmienne i zakres](rozdzialy/01-javascript-fundamenty.md#14-zmienne-i-zakres) | `var`/`let`/`const`, block vs function scope, hoisting, Temporal Dead Zone | ⬜ |
| 1.5 | [Funkcje](rozdzialy/01-javascript-fundamenty.md#15-funkcje) | deklaracja vs wyrażenie vs strzałkowa, parametry domyślne, funkcje wyższego rzędu, czyste funkcje | ⬜ |
| 1.6 | [Domknięcia (closures)](rozdzialy/01-javascript-fundamenty.md#16-domknięcia-closures) | jak działa, lexical scope, klasyczna pętla z `var` + `setTimeout`, zastosowania (memoizacja, fabryki, prywatność) | ⬜ |
| 1.7 | [`this`](rozdzialy/01-javascript-fundamenty.md#17-this) | 4 zasady wiązania, `this` w strzałkowej, `call`/`apply`/`bind`, utrata kontekstu w callbackach | ⬜ |
| 1.8 | [Obiekty](rozdzialy/01-javascript-fundamenty.md#18-obiekty) | literały, gettery/settery, `Object.keys/entries/freeze`, kopiowanie płytkie vs głębokie, `structuredClone` | ⬜ |
| 1.9 | [Prototypy i klasy](rozdzialy/01-javascript-fundamenty.md#19-prototypy-i-klasy) | łańcuch prototypów, `__proto__` vs `prototype`, `class`, `extends`, `super`, pola prywatne `#`, `static` | ⬜ |
| 1.10 | [Tablice](rozdzialy/01-javascript-fundamenty.md#110-tablice) | `map/filter/reduce/find/some/every`, metody mutujące vs niemutujące (`toSorted`, `toSpliced`, `with`), `Array.from`, `flat` | ⬜ |
| 1.11 | [Kolekcje](rozdzialy/01-javascript-fundamenty.md#111-kolekcje) | `Map` vs obiekt, `Set`, `WeakMap`/`WeakSet` i garbage collection | ⬜ |
| 1.12 | [Iteratory i generatory](rozdzialy/01-javascript-fundamenty.md#112-iteratory-i-generatory) | protokół iteracji, `for...of` vs `for...in`, `function*`, `yield` | ⬜ |
| 1.13 | [Obsługa błędów](rozdzialy/01-javascript-fundamenty.md#113-obsługa-błędów) | `try/catch/finally`, własne klasy błędów, `Error.cause`, błędy w kodzie asynchronicznym | ⬜ |
| 1.14 | [Moduły](rozdzialy/01-javascript-fundamenty.md#114-moduły) | ES Modules vs CommonJS, named vs default export, import dynamiczny, tree shaking | ⬜ |

## 2. [JavaScript – asynchroniczność i przeglądarka](rozdzialy/02-javascript-asynchronicznosc-i-przegladarka.md)

| # | Temat | Zakres | Status |
|---|---|---|---|
| 2.1 | [Event loop](rozdzialy/02-javascript-asynchronicznosc-i-przegladarka.md#21-event-loop) | call stack, kolejka zadań, microtasks vs macrotasks, „co wypisze ten kod?” | ⬜ |
| 2.2 | [Promise](rozdzialy/02-javascript-asynchronicznosc-i-przegladarka.md#22-promise) | stany, łańcuchowanie, `then/catch/finally`, `Promise.all/allSettled/race/any` | ⬜ |
| 2.3 | [`async/await`](rozdzialy/02-javascript-asynchronicznosc-i-przegladarka.md#23-asyncawait) | obsługa błędów, równoległość vs sekwencja, pułapka `await` w pętli i w `forEach` | ⬜ |
| 2.4 | [`fetch` i anulowanie](rozdzialy/02-javascript-asynchronicznosc-i-przegladarka.md#24-fetch-i-anulowanie) | `fetch`, statusy HTTP vs wyjątki, `AbortController`, timeouty, race conditions | ⬜ |
| 2.5 | [Debounce i throttle](rozdzialy/02-javascript-asynchronicznosc-i-przegladarka.md#25-debounce-i-throttle) | różnica, implementacja od zera (klasyk live codingu) | ⬜ |
| 2.6 | [DOM i zdarzenia](rozdzialy/02-javascript-asynchronicznosc-i-przegladarka.md#26-dom-i-zdarzenia) | bubbling vs capturing, `stopPropagation` vs `preventDefault`, event delegation | ⬜ |
| 2.7 | [Przechowywanie danych](rozdzialy/02-javascript-asynchronicznosc-i-przegladarka.md#27-przechowywanie-danych) | cookies vs `localStorage` vs `sessionStorage`, bezpieczeństwo tokenów | ⬜ |
| 2.8 | [Sieć i bezpieczeństwo](rozdzialy/02-javascript-asynchronicznosc-i-przegladarka.md#28-sieć-i-bezpieczeństwo) | CORS, same-origin policy, XSS, CSRF, podstawy HTTP i cache | ⬜ |
| 2.9 | [Renderowanie w przeglądarce](rozdzialy/02-javascript-asynchronicznosc-i-przegladarka.md#29-renderowanie-w-przeglądarce) | critical rendering path, reflow vs repaint, `requestAnimationFrame`, Web Workers (ogólnie) | ⬜ |

## 3. [TypeScript](rozdzialy/03-typescript.md)

| # | Temat | Zakres | Status |
|---|---|---|---|
| 3.1 | [Podstawy i konfiguracja](rozdzialy/03-typescript.md#31-podstawy-i-konfiguracja) | po co TS, `tsconfig` i `strict`, inferencja typów, type erasure (TS nie istnieje w runtime) | ⬜ |
| 3.2 | [`type` vs `interface`](rozdzialy/03-typescript.md#32-type-vs-interface) | różnice, declaration merging, `extends` vs `&`, kiedy co | ⬜ |
| 3.3 | [Typy specjalne](rozdzialy/03-typescript.md#33-typy-specjalne) | `any` vs `unknown` vs `never` vs `void`, `object` vs `{}` | ⬜ |
| 3.4 | [Union i intersection](rozdzialy/03-typescript.md#34-union-i-intersection) | literal types, `as const`, enumy vs unie literałów | ⬜ |
| 3.5 | [Zawężanie typów](rozdzialy/03-typescript.md#35-zawężanie-typów) | `typeof`, `instanceof`, `in`, type guards (`x is T`), asercje (`asserts`) | ⬜ |
| 3.6 | [Discriminated unions](rozdzialy/03-typescript.md#36-discriminated-unions) | modelowanie stanów, exhaustive check z `never` | ⬜ |
| 3.7 | [Generyki](rozdzialy/03-typescript.md#37-generyki) | funkcje i typy generyczne, ograniczenia `extends`, wartości domyślne | ⬜ |
| 3.8 | [Operatory typów](rozdzialy/03-typescript.md#38-operatory-typów) | `keyof`, `typeof`, indexed access `T[K]`, template literal types | ⬜ |
| 3.9 | [Utility types](rozdzialy/03-typescript.md#39-utility-types) | `Partial`, `Required`, `Readonly`, `Pick`, `Omit`, `Record`, `ReturnType`, `Parameters`, `Awaited`, `NonNullable` – i jak je napisać samemu | ⬜ |
| 3.10 | [Mapped i conditional types](rozdzialy/03-typescript.md#310-mapped-i-conditional-types) | `infer`, typy rozdzielne (distributive), modyfikatory `-?` / `readonly` | ⬜ |
| 3.11 | [`satisfies` vs `as`](rozdzialy/03-typescript.md#311-satisfies-vs-as) | różnice, kiedy asercja jest niebezpieczna, `!` (non-null assertion) | ⬜ |
| 3.12 | [Strukturalne typowanie](rozdzialy/03-typescript.md#312-strukturalne-typowanie) | duck typing, excess property check, kompatybilność typów funkcji | ⬜ |

## 4. [React – podstawy i model działania](rozdzialy/04-react-podstawy-i-model-dzialania.md)

| # | Temat | Zakres | Status |
|---|---|---|---|
| 4.1 | [Model Reacta](rozdzialy/04-react-podstawy-i-model-dzialania.md#41-model-reacta) | deklaratywność, Virtual DOM, reconciliation, render phase vs commit phase | ⬜ |
| 4.2 | [JSX i komponenty](rozdzialy/04-react-podstawy-i-model-dzialania.md#42-jsx-i-komponenty) | JSX → `createElement`, komponenty funkcyjne, typowanie props, `children`, `ReactNode` vs `ReactElement` | ⬜ |
| 4.3 | [Listy i `key`](rozdzialy/04-react-podstawy-i-model-dzialania.md#43-listy-i-key) | po co `key`, dlaczego nie index, `key` jako reset stanu | ⬜ |
| 4.4 | [Stan](rozdzialy/04-react-podstawy-i-model-dzialania.md#44-stan) | `useState`, niemutowalność, aktualizacja funkcyjna, batching, stan pochodny (nie trzymać w state) | ⬜ |
| 4.5 | [Kiedy komponent się renderuje](rozdzialy/04-react-podstawy-i-model-dzialania.md#45-kiedy-komponent-się-renderuje) | przyczyny re-renderu, rodzic → dzieci, referencje obiektów i funkcji | ⬜ |
| 4.6 | [`useReducer`](rozdzialy/04-react-podstawy-i-model-dzialania.md#46-usereducer) | kiedy zamiast `useState`, typowanie akcji (discriminated unions) | ⬜ |
| 4.7 | [Zdarzenia i formularze](rozdzialy/04-react-podstawy-i-model-dzialania.md#47-zdarzenia-i-formularze) | SyntheticEvent, controlled vs uncontrolled, typowanie eventów | ⬜ |
| 4.8 | [Komunikacja komponentów](rozdzialy/04-react-podstawy-i-model-dzialania.md#48-komunikacja-komponentów) | props, lifting state up, prop drilling, kompozycja zamiast dziedziczenia | ⬜ |

## 5. [React – hooki, wydajność i nowoczesne wzorce](rozdzialy/05-react-hooki-wydajnosc-i-wzorce.md)

| # | Temat | Zakres | Status |
|---|---|---|---|
| 5.1 | [`useEffect`](rozdzialy/05-react-hooki-wydajnosc-i-wzorce.md#51-useeffect) | tablica zależności, cleanup, StrictMode i podwójne wywołanie, **kiedy efekt nie jest potrzebny** | ⬜ |
| 5.2 | [`useRef`](rozdzialy/05-react-hooki-wydajnosc-i-wzorce.md#52-useref) | referencje do DOM, wartości bez re-renderu, `forwardRef` vs `ref` jako prop w React 19 | ⬜ |
| 5.3 | [`useLayoutEffect` i inne](rozdzialy/05-react-hooki-wydajnosc-i-wzorce.md#53-uselayouteffect-i-inne) | `useLayoutEffect`, `useId`, `useSyncExternalStore`, `useImperativeHandle` | ⬜ |
| 5.4 | [Context](rozdzialy/05-react-hooki-wydajnosc-i-wzorce.md#54-context) | `createContext`, `useContext` / `use`, kiedy Context, a kiedy store (Zustand/Redux), problem re-renderów | ⬜ |
| 5.5 | [Własne hooki](rozdzialy/05-react-hooki-wydajnosc-i-wzorce.md#55-własne-hooki) | zasady hooków i dlaczego istnieją, wydzielanie logiki, typowanie | ⬜ |
| 5.6 | [Memoizacja](rozdzialy/05-react-hooki-wydajnosc-i-wzorce.md#56-memoizacja) | `memo`, `useMemo`, `useCallback` – kiedy pomaga, kiedy szkodzi, React Compiler | ⬜ |
| 5.7 | [Code splitting](rozdzialy/05-react-hooki-wydajnosc-i-wzorce.md#57-code-splitting) | `lazy`, `Suspense`, dynamiczne importy tras | ⬜ |
| 5.8 | [Error Boundaries](rozdzialy/05-react-hooki-wydajnosc-i-wzorce.md#58-error-boundaries) | co łapią, czego nie łapią, obsługa błędów asynchronicznych | ⬜ |
| 5.9 | [Concurrent React](rozdzialy/05-react-hooki-wydajnosc-i-wzorce.md#59-concurrent-react) | `useTransition`, `useDeferredValue`, priorytety renderowania | ⬜ |
| 5.10 | [React 19](rozdzialy/05-react-hooki-wydajnosc-i-wzorce.md#510-react-19) | Actions, `useActionState`, `useOptimistic`, `useFormStatus`, `use` | ⬜ |
| 5.11 | [Renderowanie na serwerze](rozdzialy/05-react-hooki-wydajnosc-i-wzorce.md#511-renderowanie-na-serwerze) | CSR vs SSR vs SSG vs RSC, hydracja, Server Components i Server Functions (ogólnie) | ⬜ |
| 5.12 | [Wzorce komponentów](rozdzialy/05-react-hooki-wydajnosc-i-wzorce.md#512-wzorce-komponentów) | compound components, render props, HOC, headless components, portale | ⬜ |
| 5.13 | [Zarządzanie stanem](rozdzialy/05-react-hooki-wydajnosc-i-wzorce.md#513-zarządzanie-stanem) | stan lokalny vs globalny vs serwerowy vs URL, przegląd bibliotek | ⬜ |

## 6. [Zod](rozdzialy/06-zod.md)

| # | Temat | Zakres | Status |
|---|---|---|---|
| 6.1 | [Po co Zod](rozdzialy/06-zod.md#61-po-co-zod) | walidacja w runtime vs typy w compile time, „parse, don't validate” | ⬜ |
| 6.2 | [Schematy i typy](rozdzialy/06-zod.md#62-schematy-i-typy) | prymitywy, obiekty, tablice, unie, `z.infer`, `z.input` vs `z.output` | ⬜ |
| 6.3 | [Parsowanie](rozdzialy/06-zod.md#63-parsowanie) | `parse` vs `safeParse`, obsługa i formatowanie błędów | ⬜ |
| 6.4 | [Transformacje i walidacje własne](rozdzialy/06-zod.md#64-transformacje-i-walidacje-własne) | `transform`, `refine`/`superRefine`, `coerce`, wartości domyślne | ⬜ |
| 6.5 | [Zastosowania](rozdzialy/06-zod.md#65-zastosowania) | walidacja odpowiedzi API, formularzy (React Hook Form + resolver), zmiennych env, search params | ⬜ |

## 7. [React Router](rozdzialy/07-react-router.md)

| # | Temat | Zakres | Status |
|---|---|---|---|
| 7.1 | [Podstawy routingu](rozdzialy/07-react-router.md#71-podstawy-routingu) | SPA routing, History API, tryby v7 (declarative / data / framework) | ⬜ |
| 7.2 | [Trasy i nawigacja](rozdzialy/07-react-router.md#72-trasy-i-nawigacja) | zagnieżdżone trasy, `Outlet`, layouty, `Link`/`NavLink`, `useNavigate` | ⬜ |
| 7.3 | [Parametry](rozdzialy/07-react-router.md#73-parametry) | `useParams`, search params (`useSearchParams`), stan w URL | ⬜ |
| 7.4 | [Loadery i akcje](rozdzialy/07-react-router.md#74-loadery-i-akcje) | `loader`, `action`, `Form`, `useFetcher`, porównanie z pobieraniem w efekcie | ⬜ |
| 7.5 | [Błędy, lazy loading i ochrona tras](rozdzialy/07-react-router.md#75-błędy-lazy-loading-i-ochrona-tras) | `errorElement`/ErrorBoundary tras, lazy routes, protected routes i autoryzacja | ⬜ |

## 8. [TanStack Query](rozdzialy/08-tanstack-query.md)

| # | Temat | Zakres | Status |
|---|---|---|---|
| 8.1 | [Server state vs client state](rozdzialy/08-tanstack-query.md#81-server-state-vs-client-state) | dlaczego nie `useEffect` + `fetch`, problemy, które rozwiązuje | ⬜ |
| 8.2 | [`useQuery` i klucze](rozdzialy/08-tanstack-query.md#82-usequery-i-klucze) | query keys, zależności w kluczu, `enabled`, `select`, `queryOptions` | ⬜ |
| 8.3 | [Cache](rozdzialy/08-tanstack-query.md#83-cache) | `staleTime` vs `gcTime`, stale-while-revalidate, refetch on focus/reconnect, retry | ⬜ |
| 8.4 | [Mutacje](rozdzialy/08-tanstack-query.md#84-mutacje) | `useMutation`, invalidacja, `setQueryData`, optimistic updates z rollbackiem | ⬜ |
| 8.5 | [Zaawansowane](rozdzialy/08-tanstack-query.md#85-zaawansowane) | paginacja, `useInfiniteQuery`, prefetching (także w loaderach routera), `useSuspenseQuery`, fabryki kluczy | ⬜ |
| 8.6 | [Stany i błędy](rozdzialy/08-tanstack-query.md#86-stany-i-błędy) | `isPending` vs `isFetching` vs `isLoading`, obsługa błędów, placeholder i initial data | ⬜ |

## 9. [Testowanie i jakość](rozdzialy/09-testowanie-i-jakosc.md)

| # | Temat | Zakres | Status |
|---|---|---|---|
| 9.1 | [Strategia testów](rozdzialy/09-testowanie-i-jakosc.md#91-strategia-testów) | piramida/trofeum testów, unit vs integracyjne vs E2E, co warto testować | ⬜ |
| 9.2 | [Testowanie komponentów](rozdzialy/09-testowanie-i-jakosc.md#92-testowanie-komponentów) | Vitest/Jest, React Testing Library, zapytania (`getBy` vs `findBy` vs `queryBy`), `user-event` | ⬜ |
| 9.3 | [Mockowanie](rozdzialy/09-testowanie-i-jakosc.md#93-mockowanie) | MSW, testowanie hooków i zapytań TanStack Query | ⬜ |
| 9.4 | [Dostępność](rozdzialy/09-testowanie-i-jakosc.md#94-dostępność) | semantyczny HTML, ARIA, obsługa klawiatury | ⬜ |
| 9.5 | [Wydajność aplikacji](rozdzialy/09-testowanie-i-jakosc.md#95-wydajność-aplikacji) | React DevTools Profiler, Core Web Vitals, wirtualizacja list, rozmiar bundla | ⬜ |
| 9.6 | [Narzędzia](rozdzialy/09-testowanie-i-jakosc.md#96-narzędzia) | Vite, ESLint, Prettier, Git, CI – jak o tym opowiedzieć | ⬜ |

## 10. [Rozmowa rekrutacyjna – finał](rozdzialy/10-rozmowa-rekrutacyjna-final.md)

| # | Temat | Zakres | Status |
|---|---|---|---|
| 10.1 | [Live coding – klasyki](rozdzialy/10-rozmowa-rekrutacyjna-final.md#101-live-coding--klasyki) | debounce, własny `Promise.all`, `useFetch`/`useDebounce`, autocomplete, lista z filtrowaniem i paginacją | ⬜ |
| 10.2 | [Znajdź błąd](rozdzialy/10-rozmowa-rekrutacyjna-final.md#102-znajdź-błąd) | komponenty z nieskończoną pętlą, stale closure, brakującą zależnością, mutacją stanu | ⬜ |
| 10.3 | [System design frontendu](rozdzialy/10-rozmowa-rekrutacyjna-final.md#103-system-design-frontendu) | jak zaprojektować aplikację: struktura, stan, cache, routing, obsługa błędów | ⬜ |
| 10.4 | [Próbna rozmowa](rozdzialy/10-rozmowa-rekrutacyjna-final.md#104-próbna-rozmowa) | pełna symulacja: teoria, kod, design, pytania o doświadczenie | ⬜ |

---

## 🧾 Zamknięte tematy
| Data | Temat | Uwagi |
|---|---|---|
| 2026-11-30 | 1.1 Typy danych | dopytane: zastosowania `Symbol`, reprezentacja symbolu w silniku |
| 2026-12-03 | 1.2 Porównania i koercja | — |
