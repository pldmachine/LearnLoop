# Część 1 – Platforma i środowisko

[⬅️ Plan powtórki](../README.md) · [📰 Nowości](../nowosci.md) · Następna część: 2 – C# podstawy *(wkrótce)*

Notatki z tematów tej części. Temat dostaje pełną notatkę, gdy go omówimy, a znacznik ✅ po komendzie `wyczerpane`.

| # | Temat | Status |
|---|---|---|
| 1.1 | [Ekosystem .NET dziś](#11--ekosystem-net-dziś-wersje-lts-i-sts) | 🟡 |
| 1.2 | Jak działa runtime | ⬜ |
| 1.3 | SDK, CLI i projekt | ⬜ |
| 1.4 | Pakiety i budowanie | ⬜ |
| 1.5 | Host, konfiguracja, Options | ⬜ |
| 1.6 | Logowanie i obserwowalność | ⬜ |
| 1.7 | Nowoczesny szkielet kodu | ⬜ |

---

## 1.1 – Ekosystem .NET dziś: wersje, LTS i STS

### Definicja: co dziś znaczy „.NET”

Słowo „.NET” oznacza dziś trzy różne rzeczy i rekruterzy lubią sprawdzać, czy kandydat je rozróżnia.

1. **.NET Framework** to oryginalna platforma z 2002 roku. Działa tylko na Windows. Ostatnia wersja to 4.8.1 i nie będzie już nowych wersji. Microsoft dalej ją łata (jest częścią Windows), ale nie dodaje funkcji. Spotkasz ją w starszych systemach: WebForms, WCF po stronie serwera, stare ASP.NET MVC 5.
2. **.NET** (dawniej **.NET Core**) to nowa, wieloplatformowa implementacja: Windows, Linux, macOS, kontenery. Od wersji 5 (2020) Microsoft usunął z nazwy słowo „Core”, żeby pokazać, że to jest jedyna linia rozwoju. Wersja 4 została pominięta, żeby nie mylić jej z .NET Framework 4.x. Dziś mamy .NET 10 i .NET 11.
3. **.NET Standard** to nie platforma, tylko **specyfikacja zestawu API**, czyli umowa „biblioteka zbudowana pod .NET Standard 2.0 zadziała i na .NET Framework 4.6.1+, i na .NET Core 2.0+”. Służyła do współdzielenia bibliotek w okresie przejściowym. Dziś nowych wersji nie ma. Używa się jej tylko wtedy, gdy biblioteka nadal musi działać na .NET Framework. W pozostałych przypadkach biblioteki celują w konkretne `net8.0`, `net10.0` i tak dalej.

> 🔁 **Porównanie z frontendem:** .NET Framework i .NET to trochę jak dwa różne runtime’y (jak przeglądarka i Node.js), które dzielą język, ale nie całą bibliotekę standardową. .NET Standard przypomina „wspólny podzbiór API”, który gwarantuje, że paczka zadziała w obu miejscach.

### Jak działa cykl wydań

Microsoft wydaje nową główną wersję .NET **co roku w listopadzie**. Każda wersja ma jeden z dwóch typów wsparcia:

- **LTS (Long Term Support)** to wersje **parzyste** (6, 8, 10). Są wspierane przez **3 lata**. Firmy zwykle trzymają na nich produkcję.
- **STS (Standard Term Support)** to wersje **nieparzyste** (7, 9, 11). Przez lata były wspierane 18 miesięcy, ale **od .NET 9 Microsoft wydłużył STS do 24 miesięcy**. Powód: firmy obawiały się wchodzić na STS, bo koniec wsparcia przychodził szybciej niż koniec wsparcia poprzedniej LTS.

Skutek tej zmiany widać w kalendarzu: **.NET 8 (LTS) i .NET 9 (STS) straciły wsparcie tego samego dnia, 10 listopada 2026**, czyli w dniu premiery .NET 11.

| Wersja | Typ | Wydanie | Koniec wsparcia |
|---|---|---|---|
| .NET 8 | LTS | XI 2023 | XI 2026 (już po) |
| .NET 9 | STS | XI 2024 | XI 2026 (już po) |
| .NET 10 | LTS | XI 2025 | XI 2028 |
| .NET 11 | STS | XI 2026 | ok. XI 2028 |

Poza wersjami głównymi co miesiąc (zwykle w drugi wtorek, „Patch Tuesday”) wychodzą **wersje serwisowe**, np. 10.0.1, 10.0.2. Zawierają poprawki bezpieczeństwa. „Wspierana wersja” oznacza w praktyce, że na tej linii dostajesz te poprawki. Aplikacja na .NET 8 po 10.11.2026 nie dostanie już poprawek bezpieczeństwa.

### Wersje języka a wersje platformy

Wersja C# jest powiązana z wersją .NET, bo kompilator dostarczany jest w SDK, a niektóre funkcje języka wymagają wsparcia runtime’u lub biblioteki.

| .NET | C# domyślnie |
|---|---|
| .NET 8 | C# 12 |
| .NET 9 | C# 13 |
| .NET 10 | C# 14 |
| .NET 11 | C# 15 |

Domyślna wersja języka wynika z `TargetFramework` w pliku `.csproj`. Można ją zmienić właściwością `<LangVersion>`, ale ustawianie nowszego języka na starszym frameworku nie jest wspierane i część funkcji po prostu nie zadziała.

### Przykład: jak sprawdzić, co masz na maszynie

```bash
dotnet --info            # pokazuje wersję SDK, runtime'y i system
dotnet --list-sdks       # zainstalowane SDK, np. 10.0.100, 11.0.100
dotnet --list-runtimes   # zainstalowane runtime'y (Microsoft.NETCore.App, Microsoft.AspNetCore.App)
```

Omówienie:
- **SDK** to narzędzia do budowania (kompilator, MSBuild, CLI). Potrzebny na maszynie deweloperskiej i w CI.
- **Runtime** to tylko to, co potrzebne do uruchomienia. Na serwerze produkcyjnym wystarczy runtime, a w kontenerze używa się obrazu `mcr.microsoft.com/dotnet/aspnet` zamiast `sdk`.
- Jedno SDK potrafi budować projekty na starsze frameworki. SDK 11 zbuduje projekt `net10.0`.

A tak wygląda wybór frameworka w projekcie:

```xml
<Project Sdk="Microsoft.NET.Sdk.Web">
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>  <!-- na czym aplikacja działa -->
    <Nullable>enable</Nullable>                  <!-- nullable reference types włączone -->
    <ImplicitUsings>enable</ImplicitUsings>      <!-- globalne usingi generowane automatycznie -->
  </PropertyGroup>
</Project>
```

- Linia 1: `Sdk="Microsoft.NET.Sdk.Web"` mówi MSBuildowi, że to projekt webowy. Dzięki temu dostaje referencję do ASP.NET Core bez dodawania pakietów.
- Linia 3: `TargetFramework` (TFM, Target Framework Moniker) decyduje, jakie API są dostępne i jaka wersja C# jest domyślna. Tu `net10.0`, więc C# 14.
- Biblioteka może celować w kilka frameworków naraz: `<TargetFrameworks>net10.0;net11.0</TargetFrameworks>` (liczba mnoga).

### Pułapki
> ⚠️ **„.NET Core 8” nie istnieje.** Mów „.NET 8” albo „.NET 10”. Mówienie „.NET Core” o wersjach od 5 w górę jest zrozumiałe, ale brzmi jak informacja sprzed lat. Wyjątek: nazwy **ASP.NET Core** i **EF Core** zostały z „Core” w nazwie.

> ⚠️ **STS to nie „wersja beta”.** STS jest w pełni produkcyjna i dziś wspierana 24 miesiące. Różni się tylko długością wsparcia.

> ⚠️ **EF Core 11 wymaga .NET 11.** Nie da się postawić EF Core 11 na .NET 10 LTS. Projekty na LTS zostają na EF Core 10.

> ⚠️ **Migracja z .NET Framework to nie „zmiana numeru wersji”.** Nie ma WebForms, WCF server (jest społecznościowy CoreWCF), `AppDomain` w pełnej postaci, .NET Remoting. Do migracji służy narzędzie GitHub Copilot app modernization (następca .NET Upgrade Assistant).

### Co nowego w tym obszarze
- STS wydłużone z 18 do 24 miesięcy (od .NET 9).
- .NET 8 i 9 bez wsparcia od 10.11.2026.
- Nowe narzędzie `dotnetup` (publiczny podgląd w .NET 11) do instalowania i przełączania wersji SDK, podobne w idei do `nvm` z Node.js.

### Jak o tym mówić na rozmowie (ok. 45 sekund)

> „.NET Framework to stara, tylko windowsowa platforma, zamrożona na 4.8.1. Nowy rozwój idzie w .NET, który jest wieloplatformowy i od wersji 5 nazywa się po prostu .NET. Wersje wychodzą co listopad: parzyste to LTS z trzyletnim wsparciem, nieparzyste to STS, od .NET 9 wspierane 24 miesiące. Dziś aktualne LTS to .NET 10 z C# 14, a najnowsze jest .NET 11 z C# 15, które wprowadza między innymi union types. .NET 8 i 9 właśnie straciły wsparcie, więc projekty na nich powinny planować aktualizację do 10. .NET Standard ma dziś sens tylko dla bibliotek, które muszą działać także na .NET Framework.”

### Pytania kontrolne (spróbuj odpowiedzieć, zanim przejdziesz dalej)
1. Jaka jest różnica między .NET Standard a .NET 10?
2. Dlaczego .NET 8 i .NET 9 skończyły wsparcie tego samego dnia?
3. Masz aplikację na .NET 10 i chcesz użyć EF Core 11. Co musisz zrobić?
4. Czym różni się SDK od runtime’u i który z nich jest w obrazie Dockera do uruchomienia aplikacji?

[⬅️ Plan powtórki](../README.md)
