# 📰 Nowości w .NET, C#, ASP.NET Core i EF Core – od .NET 5 do .NET 11

[⬅️ Plan powtórki](README.md)

Ten plik jest mapą zmian. Każda wersja ma krótką listę tego, o co **realnie mogą zapytać na rozmowie** albo co warto rzucić od siebie, żeby pokazać, że jesteś na bieżąco. Szczegóły omawiamy w tematach z planu (numer tematu w nawiasie).

## Oś czasu i wsparcie

| Wersja | Wydanie | Typ | Język | Stan na grudzień 2026 |
|---|---|---|---|---|
| .NET 5 | XI 2020 | Current | C# 9 | nie wspierany |
| .NET 6 | XI 2021 | LTS | C# 10 | nie wspierany |
| .NET 7 | XI 2022 | STS | C# 11 | nie wspierany |
| .NET 8 | XI 2023 | LTS | C# 12 | **koniec wsparcia 10.11.2026** |
| .NET 9 | XI 2024 | STS | C# 13 | **koniec wsparcia 10.11.2026** |
| .NET 10 | XI 2025 | **LTS** (3 lata) | C# 14 | wspierany do XI 2028 |
| .NET 11 | XI 2026 | **STS** (24 miesiące) | C# 15 | aktualny |

Co warto wiedzieć o cyklu wydań:
- Nowa wersja wychodzi co roku w listopadzie, razem z konferencją .NET Conf.
- Wersje parzyste są LTS (Long Term Support), czyli wspierane przez 3 lata. Wersje nieparzyste są STS (Standard Term Support).
- Od .NET 9 wersje STS są wspierane przez **24 miesiące** zamiast 18. Dlatego .NET 9 i .NET 8 skończyły wsparcie tego samego dnia.
- Firmy zwykle stoją na LTS. Na rozmowie bezpieczna odpowiedź brzmi: „produkcyjnie celowałbym w .NET 10 LTS, .NET 11 rozważyłbym dla nowych projektów, które i tak będą aktualizowane co rok”.

---

## .NET 5, 6 i 7 – fundament „nowego” .NET (temat 7.1)

Jeśli ostatnio świadomie pracowałeś na .NET Core 3.1 albo .NET 5, to te rzeczy prawdopodobnie znasz, ale warto je mieć w jednym miejscu.

**.NET 5 (C# 9)**
- Koniec nazwy „Core” i unifikacja: .NET Framework 4.8 to ostatnia wersja Frameworka, rozwój idzie tylko w .NET.
- Rekordy (`record`), właściwości `init`, top-level statements, wzorce relacyjne (`>`, `<`) i logiczne (`and`, `or`, `not`).

**.NET 6 (LTS, C# 10)**
- **Minimal APIs** i nowy model hostingu: cały start aplikacji w jednym `Program.cs`, bez klasy `Startup`.
- Global usings, implicit usings, file-scoped namespaces (`namespace X;`), `record struct`.
- Typy `DateOnly` i `TimeOnly`, `PriorityQueue`, LINQ `Chunk`, `MaxBy`, `MinBy`, `DistinctBy`.
- Hot Reload.

**.NET 7 (C# 11)**
- `required` members, raw string literals (`"""…"""`), list patterns (`[1, 2, ..]`), generic math (static abstract members w interfejsach).
- ASP.NET Core: **rate limiting middleware**, **output caching**, endpoint filters i route groups w Minimal APIs.
- EF Core 7: **`ExecuteUpdate` i `ExecuteDelete`** (masowe operacje bez ładowania encji), kolumny JSON, TPC.

---

## .NET 8 – LTS, listopad 2023 (temat 7.2)

**C# 12**
- **Primary constructors** dla klas i struktur: `public class OrderService(IRepo repo) { … }`. Parametr nie jest polem tylko do odczytu, można go nadpisać, co bywa pułapką.
- **Collection expressions:** `int[] a = [1, 2, 3];`, `List<int> b = [.. a, 4];`.
- Domyślne wartości parametrów w lambdach, `using` alias dla dowolnego typu, inline arrays, atrybut `[Experimental]`, interceptory (eksperymentalnie).

**Runtime i biblioteki**
- `TimeProvider` (abstrakcja czasu, wreszcie testowalny `DateTime.Now`).
- `FrozenDictionary` i `FrozenSet` (szybki odczyt, budowane raz).
- Dynamic PGO włączone domyślnie, duże zyski wydajności.
- `System.Text.Json`: obsługa `required`, `JsonNamingPolicy.SnakeCaseLower`, deserializacja do właściwości tylko do odczytu.

**ASP.NET Core 8**
- **Keyed services** w DI: `AddKeyedSingleton<IStorage, S3Storage>("s3")` i `[FromKeyedServices("s3")]`.
- **`IExceptionHandler`** jako zalecany sposób globalnej obsługi wyjątków.
- **Identity API endpoints** (`MapIdentityApi<TUser>()`) dla SPA i aplikacji mobilnych.
- Native AOT dla Minimal APIs (`WebApplication.CreateSlimBuilder`).
- Blazor Web App: jeden model z trybami renderowania (Static SSR, Server, WebAssembly, Auto).
- Short-circuit routing, `Microsoft.Extensions.Http.Resilience` (Polly v8 pod spodem).

**EF Core 8**
- **Complex types** (value objects bez klucza, alternatywa dla owned types).
- **Primitive collections:** `List<int>` albo `string[]` jako kolumna (zapisywane jako JSON).
- `SqlQuery<T>` dla typów niezmapowanych, `HierarchyId`, `DateOnly`/`TimeOnly` w SQL Server.

---

## .NET 9 – STS, listopad 2024 (temat 7.3)

**C# 13**
- `params` dla dowolnych kolekcji (`params ReadOnlySpan<T>`, `params List<T>`).
- Nowy typ **`System.Threading.Lock`** i `lock` na nim (szybszy i bardziej jawny niż `lock (object)`).
- Sekwencja `\e` (escape), `partial` properties, `ref struct` w metodach async i iteratorach, `allows ref struct` w generykach, atrybut `OverloadResolutionPriority`.

**Biblioteki**
- LINQ: `CountBy`, `AggregateBy`, `Index`.
- `System.Text.Json`: opcje dla wcięć, `JsonSchemaExporter`, respektowanie nullable annotations.
- `Base64Url`, `Task.WhenEach`.

**ASP.NET Core 9**
- **Wbudowane generowanie dokumentu OpenAPI** (`Microsoft.AspNetCore.OpenApi`, `AddOpenApi()`, `MapOpenApi()`). **Swashbuckle zniknął z szablonów projektów.** UI zwykle przez Scalar albo Swagger UI dodany ręcznie.
- **`HybridCache`**: cache dwupoziomowy (pamięć + rozproszony) z ochroną przed stampede (wiele żądań nie liczy tej samej wartości naraz). Wersja stabilna pakietu pojawiła się na początku 2025.
- `MapStaticAssets` (kompresja i fingerprinting plików statycznych w czasie budowania).
- `TypedResults.InternalServerError`, ulepszenia Blazor.

**EF Core 9**
- `UseSeeding` / `UseAsyncSeeding` jako zalecany sposób seedowania.
- Blokada migracji przy równoległym uruchomieniu, ostrzeżenie o niezaaplikowanych zmianach modelu.
- Duża przebudowa providera Cosmos DB, ulepszenia translacji zapytań.

**Ekosystem**
- **.NET Aspire 9** (od 2025 po prostu **Aspire**): lokalna orkiestracja aplikacji rozproszonych, dashboard z logami, tracingiem i metrykami.

---

## .NET 10 – LTS, listopad 2025 (temat 7.4)

To jest wersja, na której stoi dziś większość nowych projektów produkcyjnych. **Warto znać ją najlepiej.**

**C# 14**
- **Extension members:** nowa składnia bloków `extension`, która pozwala dodawać nie tylko metody, ale też **właściwości rozszerzające i statyczne składowe rozszerzające**.
  ```csharp
  public static class EnumerableExtensions
  {
      extension<T>(IEnumerable<T> source)
      {
          public bool IsEmpty => !source.Any();   // właściwość rozszerzająca
      }
  }
  ```
- **Słowo kluczowe `field`** w akcesorach właściwości: dostęp do pola generowanego przez kompilator bez ręcznego pola prywatnego.
  ```csharp
  public string Name { get; set => field = value.Trim(); }
  ```
- **Null-conditional assignment:** `customer?.Address = newAddress;` (przypisanie wykona się tylko, gdy `customer` nie jest `null`).
- Niejawne konwersje do `Span<T>` i `ReadOnlySpan<T>`, `nameof(List<>)` dla niezamkniętych generyków, modyfikatory (`ref`, `out`) w lambdach bez podawania typów, `partial` konstruktory i zdarzenia, własne operatory złożonego przypisania (`+=`).

**SDK i narzędzia**
- **File-based apps:** `dotnet run app.cs` uruchamia pojedynczy plik bez projektu, z dyrektywami `#:package`, `#:sdk`.
- Format solucji **`.slnx`** (XML, czytelny w diffach) jako domyślny dla nowych solucji.
- `dotnet tool exec` / `dnx` do jednorazowego uruchamiania narzędzi.

**ASP.NET Core 10**
- **Wbudowana walidacja w Minimal APIs:** `builder.Services.AddValidation();` i DataAnnotations działają bez dodatkowych bibliotek.
- **Server-Sent Events:** `TypedResults.ServerSentEvents(...)`.
- OpenAPI 3.1 domyślnie, możliwość generowania dokumentu w YAML.
- **Passkeys** (WebAuthn) w ASP.NET Core Identity.
- Endpointy API z uwierzytelnianiem cookie zwracają 401/403 zamiast przekierowania na stronę logowania.
- Blazor: `[PersistentState]` do zachowania stanu między prerenderingiem a interaktywnością, ulepszenia QuickGrid, lepsze ładowanie skryptów.

**EF Core 10**
- **Operatory `LeftJoin` i `RightJoin`** w LINQ (koniec z `GroupJoin` + `SelectMany` + `DefaultIfEmpty`).
- **Named query filters:** kilka nazwanych filtrów globalnych na encję i selektywne wyłączanie (`IgnoreQueryFilters(["SoftDelete"])`).
- `ExecuteUpdateAsync` przyjmuje zwykłą lambdę (można budować aktualizacje warunkowo w kodzie).
- Complex types mapowane do kolumn JSON, obsługa typu `json` i wyszukiwania wektorowego w SQL Server 2025 i Azure SQL.

**AI**
- `Microsoft.Extensions.AI` (wspólne abstrakcje `IChatClient`, `IEmbeddingGenerator`).
- **Microsoft Agent Framework** (następca Semantic Kernel i AutoGen w świecie .NET) oraz oficjalny **C# SDK dla MCP** (Model Context Protocol).

---

## .NET 11 – STS, listopad 2026 (temat 7.5)

Wydany ok. 10 listopada 2026. Wsparcie 24 miesiące. Najświeższe rzeczy, które dobrze wspomnieć, żeby pokazać, że śledzisz platformę.

**C# 15**
- **Union types** (słowo kluczowe `union`) z kontrolą kompletności w wyrażeniach `switch`. To duża zmiana, o którą społeczność prosiła latami.
  ```csharp
  public union IntOrString(int, string);
  ```
- **Closed hierarchies** (zamknięte hierarchie klas, kompilator wie o wszystkich podtypach, co też daje kompletność w `switch`).
- Argumenty w collection expressions, extension indexers, etykietowane `break` i `continue`.
- Prace nad bezpieczeństwem pamięci (memory safety) – według InfoQ nadal w podglądzie.

**Runtime**
- **Runtime Async:** obsługa `async/await` przeniesiona częściowo do runtime’u zamiast samej maszyny stanów generowanej przez kompilator. Efekt: czytelniejsze stack trace’y i mniejszy narzut. ⚠️ Źródła różnią się co do statusu (dokumentacja Microsoft mówi, że nie wymaga już flagi preview, InfoQ, że jest za flagą). Na rozmowie mów: „pojawił się Runtime Async, który przenosi async do runtime’u”.
- Podniesione minimalne wymagania sprzętowe (x64 baseline x86-64-v2), szybszy Native AOT.

**Biblioteki**
- Kompresja **Zstandard** w `System.IO.Compression`.
- Nowe typy `Decimal32`, `Decimal64`, `Decimal128`, generyczny `Complex<T>`.
- LINQ **`FullJoin`** oraz `Join`/`GroupJoin` zwracające krotki.
- `System.Text.Json`: obsługa unii z C# i F#, JSON Lines.
- `EqualityComparer<T>.Create`, nowe strumienie (`StringStream`, `ReadOnlyMemoryStream` i inne), `DnsResolver`, uproszczony `Process` (uruchom i przechwyć wyjście).

**SDK**
- CLI `dotnet` startuje przez Native AOT (szybsze komendy), serwer MSBuild domyślnie włączony.
- `dotnet test`: `--timeout`, `--maximum-failed-tests`, szablony z xUnit v3 lub NUnit przez `--test-runner`.
- `dotnet new mcpserver` (szablon serwera MCP), `dotnetup` w publicznym podglądzie.
- File-based apps: dyrektywa `#:include`.

**ASP.NET Core 11**
- **OpenAPI 3.2 domyślnie** (powrót do 3.1 przez `options.OpenApiVersion`).
- **Kompresja odpowiedzi Zstandard** włączona domyślnie.
- Asynchroniczna walidacja w Minimal APIs (`AsyncValidationAttribute`, `IAsyncValidatableObject`), unie C# w payloadach JSON, atrybut `[ShortCircuit]`.
- SignalR: odświeżanie uwierzytelnienia w trakcie połączenia (`EnableAuthenticationRefresh`).
- Blazor: `CacheView`, walidacja po stronie klienta w formularzach static SSR, automatyczne wstrzymywanie obwodu (circuit pause), TempData i sesja jako parametry, szablon Web Worker. Eksperymentalnie: komponenty AI dla Blazor, Device Bound Session Credentials.
- ⚠️ Zmiana: `app.UseAntiforgery()` zniknęło z szablonów Blazor Web App.

**EF Core 11** (wymaga .NET 11, nie działa na .NET 10)
- Complex types i kolumny JSON działają z dziedziczeniem TPT i TPC.
- Klucze i indeksy na właściwościach complex types.
- Lepszy SQL dla split queries i `Include` relacji do-jednego (mniej zbędnych JOIN i ORDER BY).
- Translacja `FullJoin` do `FULL JOIN`, `MaxByAsync`, `MinByAsync`.
- SQL Server: full-text search konfigurowany w modelu, funkcje JSON (`JsonContains`, `JsonPathExists`), indeksy JSON, `DateTrunc`. Eksperymentalnie: indeksy wektorowe i `VECTOR_SEARCH()`.
- CLI migracji: `dotnet ef database update <migracja> --add`, plik domyślnych ustawień `.config/dotnet-ef.json`.
- **Ważne breaking changes:** `UseSqlServer` domyślnie zakłada poziom zgodności 160 (SQL Server 2022), `Migrate()` rzuca wyjątek, gdy nie ma żadnych migracji, `Microsoft.Data.SqlClient` 7.0 (uwierzytelnianie Entra ID w osobnym pakiecie), w Cosmos usunięto synchroniczne I/O.

**Inne**
- .NET MAUI domyślnie na CoreCLR zamiast Mono.

---

## Zmiany w ekosystemie, o których warto wiedzieć (nie tylko Microsoft)

| Biblioteka | Co się zmieniło | Co mówić na rozmowie |
|---|---|---|
| **MediatR, AutoMapper** | Od 2025 licencja komercyjna dla firm (Lucky Penny Software). | Wiem o zmianie licencji. Alternatywy: własne proste dispatchery, Wolverine, Mapperly (source generator) albo ręczne mapowanie. |
| **MassTransit** | Wersja 9 komercyjna, v8 open source z ograniczonym wsparciem. | Znam alternatywy: Wolverine, Rebus, bezpośrednio Azure Service Bus SDK. |
| **FluentAssertions** | Od v8 (2025) płatna licencja komercyjna. | Alternatywy: Shouldly, AwesomeAssertions (fork), wbudowane asercje. |
| **Moq** | Kontrowersja SponsorLink w 2023 r. | Wiele zespołów przeszło na NSubstitute. |
| **Swashbuckle** | Usunięty z szablonów od .NET 9. | Wbudowane `Microsoft.AspNetCore.OpenApi` + Scalar lub Swagger UI. |
| **xUnit** | xUnit v3 i nowa platforma Microsoft.Testing.Platform. | Znam oba runnery (VSTest i MTP). |

⚠️ Stan licencji bibliotek zmienia się. Przed rozmową w konkretnej firmie warto sprawdzić, czego używają.

## Źródła
- [What's new in .NET 11](https://learn.microsoft.com/en-us/dotnet/core/whats-new/dotnet-11/overview)
- [What's new in ASP.NET Core 11](https://learn.microsoft.com/en-us/aspnet/core/release-notes/aspnetcore-11)
- [What's new in EF Core 11](https://learn.microsoft.com/en-us/ef/core/what-is-new/ef-core-11.0/whatsnew) · [breaking changes EF Core 11](https://learn.microsoft.com/en-us/ef/core/what-is-new/ef-core-11.0/breaking-changes)
- [InfoQ: .NET 11 release](https://www.infoq.com/news/2026/11/dotnet-11-release/)
- [What's new in EF Core 10](https://learn.microsoft.com/en-us/ef/core/what-is-new/ef-core-10.0/whatsnew)

[⬅️ Plan powtórki](README.md)
