# 🟣 Powtórka .NET / C# / ASP.NET Core / EF Core – plan i postęp

> Baza wiedzy dla doświadczonego programisty .NET (ok. 20 lat), który ostatnio pracował głównie w React z agentami AI
> i chce **odświeżyć całość przed rozmowami rekrutacyjnymi** oraz nadrobić **nowości z .NET 8, 9, 10 i 11**.
> Tryb: **powtórka**. Podstawy zostają celowo – na prostych pytaniach najłatwiej się potknąć.

**Ostatnia aktualizacja:** 2026-12-03

## 📊 Postęp całościowy
```
[░░░░░░░░░░░░░░░░░░░░] 0%
```
| Wskaźnik | Wartość |
|---|---|
| Tematy wyczerpane (✅) | 0 / 79 |
| Tematy w trakcie (🟡) | 1 |
| Aktualny temat | [1.1 – Ekosystem .NET dziś](czesci/01-platforma.md#11--ekosystem-net-dziś-wersje-lts-i-sts) |

## 🧭 Stan technologii na dziś (grudzień 2026)

| Produkt | Wersja aktualna | Wsparcie |
|---|---|---|
| .NET (runtime + SDK) | **.NET 11** (wydany ok. 10.11.2026) | STS, 24 miesiące |
| .NET LTS | **.NET 10** (listopad 2025) | LTS do listopada 2028 |
| C# | **C# 15** (z .NET 11), C# 14 (z .NET 10) | – |
| ASP.NET Core | 11 | razem z .NET |
| EF Core | 11 (wymaga .NET 11), EF Core 10 dla .NET 10 | razem z .NET |
| .NET 8 i .NET 9 | **koniec wsparcia 10.11.2026** | – |

Szczegóły zmian wersja po wersji: [📰 Nowości .NET 5 → 11](nowosci.md).

## ✍️ Styl tłumaczenia
- **Bez skrótów myślowych.** Każdy krok rozumowania jest zapisany, nic do domyślania się.
- **Pełne zdania.** Bez strzałek i haseł zamiast wyjaśnień.
- **Pojęcia wyjaśnione przy pierwszym użyciu.**
- **Od ogółu do szczegółu:** czym to jest i po co, jak działa, przykład, pułapki.
- **Krótkie przykłady kodu z omówieniem linijka po linijce** i wyjaśnieniem, dlaczego wynik jest taki.
- **Jedna rzecz naraz.**

Komenda `prościej` oznacza: wyjaśnij bieżący fragment jeszcze raz, wolniej i na innym przykładzie.

## 🔁 Jak pracujemy
1. Wyjaśniam temat w stałym układzie: **definicja**, **jak działa pod spodem**, **przykład kodu**, **pułapki**, **co nowego w ostatnich wersjach** (jeśli dotyczy) oraz **jak o tym mówić na rozmowie** (krótka, pewna odpowiedź na 30–60 sekund).
2. Ty dopytujesz, prosisz o przykłady albo o pytania w stylu rekrutera.
3. Gdy uznasz temat za wyczerpany (`wyczerpane`), oznaczam go ✅, dopisuję notatkę do pliku części i przechodzę dalej.

## ⌨️ Komendy
| Komenda | Co robię |
|---|---|
| `dalej` / `następna lekcja` | Kolejna porcja bieżącego tematu albo następny temat. |
| `wyczerpane` | Oznaczam bieżący temat ✅ i zaczynam następny. |
| `temat 3.4` | Przeskok do wskazanego tematu. |
| `powtórka N` | Szybkie pytania z części N (bez wpływu na postęp). |
| `pytanie kontrolne` | Jedno pytanie z bieżącego tematu w stylu rekrutera. |
| `co wypisze` | Zagadka z kodem z bieżącego tematu. |
| `ćwiczenie` | Krótkie zadanie z kodem i oceną rozwiązania. |
| `wyjaśnij X jak w React/TS` | Wyjaśnienie przez porównanie z frontendem. |
| `co nowego w X` | Co zmieniło się w danym obszarze w .NET 8–11. |
| `prościej` | To samo jeszcze raz, prościej, na innym przykładzie. |
| `postęp` | Pasek postępu, aktualny temat, co dalej. |
| `eksport` | Odświeżam `struktura.json` dla aplikacji z powtórkami. |

Statusy: ⬜ do omówienia · 🟡 w trakcie · ✅ wyczerpany. Postęp = tematy ✅ / wszystkie tematy.

## 🗺️ Plan powtórki

Znacznik 🆕 oznacza temat, w którym jest dużo zmian z ostatnich wersji (.NET 8–11).

### Część 1 – Platforma i środowisko → [notatki](czesci/01-platforma.md)
| # | Temat | Zakres | Status |
|---|---|---|---|
| 1.1 | Ekosystem .NET dziś 🆕 | .NET Framework vs .NET vs .NET Standard, LTS/STS (STS teraz 24 mies.), cykl wydań, co wspierane | 🟡 |
| 1.2 | Jak działa runtime | CLR, IL, JIT, tiered compilation, Dynamic PGO, ReadyToRun, Native AOT, trimming | ⬜ |
| 1.3 | SDK, CLI i projekt 🆕 | `dotnet` CLI, SDK-style csproj, `global.json`, format `.slnx`, file-based apps (`dotnet run app.cs`) | ⬜ |
| 1.4 | Pakiety i budowanie | NuGet, Central Package Management, `Directory.Build.props`, analizatory, `TreatWarningsAsErrors` | ⬜ |
| 1.5 | Host, konfiguracja, Options | Generic Host, `IConfiguration`, źródła i kolejność, `IOptions` / `IOptionsSnapshot` / `IOptionsMonitor`, walidacja opcji | ⬜ |
| 1.6 | Logowanie i obserwowalność | `ILogger`, structured logging, `LoggerMessage` source generator, Serilog, OpenTelemetry, metryki | ⬜ |
| 1.7 | Nowoczesny szkielet kodu | top-level statements, global/implicit usings, file-scoped namespaces, `file` types | ⬜ |

### Część 2 – C#: podstawy, na których najłatwiej się potknąć
| # | Temat | Zakres | Status |
|---|---|---|---|
| 2.1 | Typy wartościowe i referencyjne | stos vs sterta, kopiowanie, boxing/unboxing, `struct` vs `class` | ⬜ |
| 2.2 | Stringi | niezmienność, interning, `StringBuilder`, interpolacja, raw string literals, porównania i kultura | ⬜ |
| 2.3 | Klasy, rekordy, struktury | `record`, `record struct`, `init`, `required`, `with`, primary constructors | ⬜ |
| 2.4 | Równość obiektów | `Equals`, `GetHashCode`, `==`, `IEquatable<T>`, równość w rekordach, klucze słowników | ⬜ |
| 2.5 | Dziedziczenie i interfejsy | `abstract`, `virtual`/`override`/`new`, `sealed`, default interface members, static abstract members | ⬜ |
| 2.6 | Modyfikatory i stałe | dostęp (`internal`, `protected internal`, `private protected`), `static`, `const` vs `readonly` | ⬜ |
| 2.7 | Nullable reference types | `?`, `!`, atrybuty `[NotNullWhen]`, migracja starego kodu | ⬜ |
| 2.8 | Wyjątki i sprzątanie zasobów | `try/catch/finally`, filtry `when`, `throw` vs `throw ex`, `using`, `IDisposable`, `IAsyncDisposable` | ⬜ |
| 2.9 | Generyki | constrainty, `in`/`out` (kowariancja, kontrawariancja), generic math | ⬜ |
| 2.10 | Delegaty, zdarzenia, lambdy | `Func`/`Action`, `event`, domknięcia (closures) i pułapka pętli, lambdy statyczne | ⬜ |
| 2.11 | Kolekcje | `List`, `Dictionary`, `HashSet`, interfejsy (`IEnumerable` … `IList`), `IReadOnly*`, `Frozen*`, `Immutable*`, złożoność | ⬜ |
| 2.12 | Parametry | `ref`, `out`, `in`, `ref readonly`, `params` (także kolekcje), argumenty nazwane i domyślne | ⬜ |

### Część 3 – C#: zaawansowany i nowoczesny
| # | Temat | Zakres | Status |
|---|---|---|---|
| 3.1 | LINQ | wykonanie odroczone, `yield`, `IEnumerable` vs `IQueryable`, wielokrotna enumeracja, nowe operatory (`CountBy`, `Index`, `LeftJoin`, `FullJoin`) | ⬜ |
| 3.2 | Pattern matching | `switch` expressions, wzorce typu, właściwości, relacyjne, list patterns | ⬜ |
| 3.3 | async/await pod spodem | maszyna stanów, `SynchronizationContext`, `ConfigureAwait`, `Task` vs `ValueTask`, deadlocki, `async void`, Runtime Async 🆕 | ⬜ |
| 3.4 | Praca asynchroniczna w praktyce | `CancellationToken`, `Task.WhenAll`/`WhenAny`, `IAsyncEnumerable`, `Channel<T>`, timeouty | ⬜ |
| 3.5 | Współbieżność i wątki | `lock` i nowy typ `Lock`, `SemaphoreSlim`, `Interlocked`, kolekcje concurrent, `Parallel.ForEachAsync`, ThreadPool | ⬜ |
| 3.6 | Wydajna pamięć | `Span<T>`, `Memory<T>`, `stackalloc`, `ArrayPool`, `ref struct` | ⬜ |
| 3.7 | Garbage Collector | generacje, LOH/POH, Server vs Workstation GC, finalizery, wzorzec Dispose, DATAS | ⬜ |
| 3.8 | Metaprogramowanie | refleksja, atrybuty, source generators, interceptory, wpływ na Native AOT | ⬜ |
| 3.9 | Nowości języka C# 12–15 🆕 | primary constructors, collection expressions, extension members, `field`, `?.=`, union types, closed hierarchies | ⬜ |
| 3.10 | Serializacja JSON | `System.Text.Json` vs Newtonsoft, opcje, source generation, polimorfizm, unie | ⬜ |

### Część 4 – ASP.NET Core
| # | Temat | Zakres | Status |
|---|---|---|---|
| 4.1 | Start aplikacji | `WebApplication.CreateBuilder`, model hostingu, Kestrel, środowiska, `launchSettings` | ⬜ |
| 4.2 | Pipeline middleware | kolejność, `Use`/`Run`/`Map`, własny middleware, short-circuit | ⬜ |
| 4.3 | Dependency Injection | Transient/Scoped/Singleton, captive dependency, scope walidacja, keyed services, `IServiceScopeFactory` | ⬜ |
| 4.4 | Routing: Controllers vs Minimal APIs | atrybuty, route groups, `TypedResults`, kiedy co wybrać | ⬜ |
| 4.5 | Model binding i walidacja 🆕 | źródła danych, DataAnnotations, FluentValidation, wbudowane `AddValidation()` (10/11) | ⬜ |
| 4.6 | Filtry | action, resource, exception, result filters, endpoint filters w Minimal APIs | ⬜ |
| 4.7 | Obsługa błędów | `ProblemDetails`, `IExceptionHandler`, `UseExceptionHandler`, kody statusu | ⬜ |
| 4.8 | Uwierzytelnianie i autoryzacja 🆕 | AuthN vs AuthZ, JWT Bearer, cookies, policies, claims, Identity API endpoints, passkeys | ⬜ |
| 4.9 | OpenAPI i wersjonowanie 🆕 | `Microsoft.AspNetCore.OpenApi` zamiast Swashbuckle, OpenAPI 3.1/3.2, Scalar, wersjonowanie API | ⬜ |
| 4.10 | Cache 🆕 | `IMemoryCache`, `IDistributedCache`, `HybridCache`, output caching vs response caching | ⬜ |
| 4.11 | Bezpieczeństwo HTTP | CORS, rate limiting, HTTPS/HSTS, antiforgery, sekrety (user-secrets, Key Vault) | ⬜ |
| 4.12 | HttpClient | `IHttpClientFactory`, typed clients, socket exhaustion, resilience (Polly v8, `AddStandardResilienceHandler`) | ⬜ |
| 4.13 | Zadania w tle | `IHostedService`, `BackgroundService`, scope w tle, kolejki, graceful shutdown | ⬜ |
| 4.14 | Komunikacja w czasie rzeczywistym | SignalR, gRPC, Server-Sent Events (`TypedResults.ServerSentEvents`) | ⬜ |
| 4.15 | Health checks, Aspire, chmura 🆕 | health checks, Aspire (orkiestracja lokalna, dashboard), konfiguracja w kontenerach | ⬜ |
| 4.16 | Blazor w pigułce | render modes (Static SSR, Server, WebAssembly, Auto), porównanie z React | ⬜ |

### Część 5 – Entity Framework Core
| # | Temat | Zakres | Status |
|---|---|---|---|
| 5.1 | DbContext | czas życia, `AddDbContext` vs pooling vs `IDbContextFactory`, wątkowość | ⬜ |
| 5.2 | Modelowanie | konwencje, Fluent API vs atrybuty, relacje 1:1, 1:N, N:M, klucze, indeksy | ⬜ |
| 5.3 | Migracje | tworzenie, skrypty idempotentne, migration bundles, wdrażanie, seeding (`UseSeeding`) | ⬜ |
| 5.4 | Change Tracker | stany encji, `AsNoTracking`, `Attach`/`Update`, rozłączone encje, `SaveChanges` pod spodem | ⬜ |
| 5.5 | Ładowanie powiązanych danych | `Include`, lazy, explicit, problem N+1, split queries, cartesian explosion | ⬜ |
| 5.6 | Zapytania LINQ → SQL | translacja, client evaluation, projekcje do DTO, paginacja, `LeftJoin` 🆕 | ⬜ |
| 5.7 | Operacje masowe i transakcje | `ExecuteUpdate`/`ExecuteDelete`, transakcje, savepoints, execution strategy | ⬜ |
| 5.8 | Współbieżność | optimistic concurrency, `rowversion`, `DbUpdateConcurrencyException` | ⬜ |
| 5.9 | Surowy SQL i Dapper | `FromSql`, `SqlQuery`, SQL injection, kiedy Dapper | ⬜ |
| 5.10 | Wydajność EF | logowanie SQL, compiled queries, compiled models, interceptory, indeksy | ⬜ |
| 5.11 | Złożone typy danych 🆕 | owned vs complex types, kolumny JSON, primitive collections, value converters | ⬜ |
| 5.12 | Filtry, dziedziczenie, multi-tenant | global (named) query filters, soft delete, shadow properties, TPH/TPT/TPC | ⬜ |
| 5.13 | Testowanie z EF | InMemory vs SQLite vs Testcontainers, dlaczego InMemory kłamie | ⬜ |

### Część 6 – Testy, architektura, praktyka
| # | Temat | Zakres | Status |
|---|---|---|---|
| 6.1 | Testy jednostkowe 🆕 | xUnit v3, NUnit, MSTest, Microsoft.Testing.Platform, mocki (NSubstitute, Moq), zmiany licencji bibliotek | ⬜ |
| 6.2 | Testy integracyjne | `WebApplicationFactory`, Testcontainers, Respawn, `TimeProvider` w testach | ⬜ |
| 6.3 | SOLID w C# | każda zasada z przykładem i kontrprzykładem | ⬜ |
| 6.4 | Architektura aplikacji | Clean Architecture, Vertical Slice, CQRS, MediatR (licencja), repozytorium nad EF – za i przeciw | ⬜ |
| 6.5 | Wzorce projektowe w .NET | Decorator, Strategy, Factory, Options, Result pattern, gdzie są w samym frameworku | ⬜ |
| 6.6 | DDD taktyczne | encje, value objects, agregaty, domain events, mapowanie w EF | ⬜ |
| 6.7 | Messaging i integracja | kolejki (RabbitMQ, Azure Service Bus), MassTransit/Wolverine, outbox, idempotencja | ⬜ |
| 6.8 | Kontenery i CI/CD | Dockerfile vs `dotnet publish` do kontenera, obrazy chiseled, GitHub Actions | ⬜ |
| 6.9 | Diagnostyka i wydajność | `dotnet-counters`, `dotnet-trace`, `dotnet-dump`, BenchmarkDotNet, profilowanie | ⬜ |
| 6.10 | AI w .NET 🆕 | `Microsoft.Extensions.AI`, Microsoft Agent Framework, MCP SDK, `dotnet new mcpserver` | ⬜ |

### Część 7 – Co się zmieniło: przegląd wersji → [nowosci.md](nowosci.md)
| # | Temat | Zakres | Status |
|---|---|---|---|
| 7.1 | .NET 5, 6, 7 w skrócie | unifikacja, Minimal APIs, top-level, rekordy, rate limiting, output cache | ⬜ |
| 7.2 | .NET 8 (LTS) | C# 12, keyed DI, `IExceptionHandler`, Identity endpoints, Native AOT dla API, EF 8 complex types | ⬜ |
| 7.3 | .NET 9 | C# 13, `Lock`, `HybridCache`, wbudowane OpenAPI, EF 9 seeding | ⬜ |
| 7.4 | .NET 10 (LTS) | C# 14, walidacja w Minimal APIs, SSE, passkeys, EF 10 `LeftJoin`, named filters | ⬜ |
| 7.5 | .NET 11 | C# 15 union types, Runtime Async, Zstandard, OpenAPI 3.2, EF 11 `FullJoin` | ⬜ |

### Część 8 – Rozmowa rekrutacyjna
| # | Temat | Zakres | Status |
|---|---|---|---|
| 8.1 | Najczęstsze pytania z C# | szybka seria z odpowiedziami na 30 sekund | ⬜ |
| 8.2 | Najczęstsze pytania z ASP.NET Core | DI, middleware, auth, wydajność | ⬜ |
| 8.3 | Najczęstsze pytania z EF Core | tracking, N+1, migracje, transakcje | ⬜ |
| 8.4 | Live coding | LINQ, kolekcje, async, refaktoring kodu z code smellami | ⬜ |
| 8.5 | System design | projekt REST API: warstwy, baza, cache, kolejki, skalowanie | ⬜ |
| 8.6 | Opowiedz o sobie i projekcie | jak opowiedzieć 20 lat doświadczenia i pracę z agentami AI jako atut | ⬜ |

## 💡 Moje sugestie do Twojego podejścia
1. **Nie pomijaj części 2.** Przy Twoim stażu rekruter często zaczyna od „prostego” pytania (boxing, `GetHashCode`, `async void`), a odpowiedź z pamięci sprzed lat może być nieaktualna albo niepełna.
2. **Pisz kod na .NET 10 lub 11 od pierwszego dnia.** Zainstaluj SDK .NET 11, załóż małe repo i do każdego tematu wrzucaj krótki przykład. Na rozmowie łatwiej mówić o czymś, co się samemu uruchomiło.
3. **Mów na głos sekcję „jak o tym mówić na rozmowie”.** Wiedza jest, brakuje świeżości w formułowaniu odpowiedzi. 30–60 sekund na temat, potem pytanie kontrolne.
4. **Rób `powtórka N` co 2–3 dni** (aplikacja z powtórkami pomoże to rozłożyć w czasie).
5. **Od części 4 buduj mini projekt:** małe API (Minimal APIs + EF Core + testy integracyjne + Docker). To będzie gotowa historia do „opowiedz o projekcie” i materiał do live codingu.
6. **Pracę z agentami AI przedstawiaj jako atut,** a nie lukę: umiesz specyfikować, weryfikować i recenzować kod. Przygotujemy to w temacie 8.6.

## 📚 Dodatkowe materiały
- [📰 Nowości .NET 5 → 11](nowosci.md)
- [Notatki z części 1 – Platforma i środowisko](czesci/01-platforma.md)
- [struktura.json](struktura.json) – eksport planu do aplikacji z powtórkami
- Oficjalne: [What's new in .NET 11](https://learn.microsoft.com/en-us/dotnet/core/whats-new/dotnet-11/overview) · [ASP.NET Core 11](https://learn.microsoft.com/en-us/aspnet/core/release-notes/aspnetcore-11) · [EF Core 11](https://learn.microsoft.com/en-us/ef/core/what-is-new/ef-core-11.0/whatsnew)

## 🧾 Historia
| Data | Temat | Wydarzenie |
|---|---|---|
| 2026-12-03 | – | Utworzono plan powtórki (79 tematów w 8 częściach) |
