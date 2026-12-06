Pomodoro – ikona w zasobniku Windows
====================================

Start:        dwuklik start-pomodoro.vbs (albo skrót z create-startmenu-shortcut.ps1 / Autostart)
Ikona:        kółko w zasobniku (przy zegarze) – czerwone = praca, zielone = krótka przerwa,
              niebieskie = długa przerwa, szare = pauza. Wypełnienie pokazuje ile zostało.
              Lewy klik: pokaż/ukryj okienko. Prawy klik: menu.
Okienko:      zawsze na wierzchu, przeciągasz je za dowolne miejsce (poza przyciskami),
              pozycja jest zapamiętywana. Start/pauza, reset odcinka, pomiń fazę,
              x chowa do zasobnika. Dwuklik na czasie = start/pauza. Prawy klik = menu.
Publikuj (⬆): zapisuje czas pracy od ostatniej publikacji jako iterację tematu zaznaczonego
              w aplikacji Nauka (http://localhost:3210, kółko 🍅 przy temacie) i zeruje timer.
              Pod czasem: "minęło X z 25:00", "do publikacji" (suma kilku pomodoro) i wybrany temat.
              Bez tematu albo bez działającej aplikacji: komunikat, timer zostaje.
Cykl:         25 min praca -> 5 min przerwa, co 4. pomodoro przerwa 15 min.
Koniec fazy:  dźwięk (Windows\Media\Alarm01.wav) + powiadomienie, okienko wyskakuje na wierzch.
Ustawienia:   settings.json (czasy, autoStartNext, sound, soundFile, pozycja, licznik dnia, naukaUrl).
              Po ręcznej edycji: menu -> Zakończ i uruchom ponownie.
Autostart:    menu -> "Uruchamiaj razem z Windows" (albo install-/uninstall-autostart.ps1).
