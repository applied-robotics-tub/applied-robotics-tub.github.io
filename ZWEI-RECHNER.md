# An der Webseite von zwei Rechnern aus arbeiten

Diese Datei wird nicht als Seite veröffentlicht (sie steht in der
`exclude`-Liste in `_config.yml`). Sie liegt aber im Repository, und das ist
öffentlich — hier gehören also keine Zugangsdaten und keine internen Notizen
hinein.

## Das Prinzip

GitHub ist die Wahrheit, nicht der einzelne Rechner. Beide Rechner sind
gleichberechtigt: jeder holt sich vor der Arbeit den aktuellen Stand und gibt
seine Änderungen danach wieder ab. Alles, was nicht gepusht ist, existiert für
den anderen Rechner nicht.

## Einmalig auf dem zweiten Rechner einrichten

**1. Git prüfen**

```
git --version
```

Fehlt es auf einem Mac, installiert `xcode-select --install` es mit.

**2. Zugangsschlüssel erzeugen** (im Browser auf github.com)

Im Konto, dem die Organisation gehört: Einstellungen → Developer settings →
Personal access tokens → **Fine-grained tokens** → Generate new token:

- Resource owner: **applied-robotics-tub**
- Repository access: **Only select repositories** →
  `applied-robotics-tub.github.io`
- Permissions → Repository permissions → **Contents: Read and write**
- Laufzeit nach Bedarf, zum Beispiel 90 Tage

Den angezeigten Schlüssel sofort kopieren, er wird nur einmal gezeigt.

Dieser Schlüssel kann ausschließlich dieses eine Repository verändern. Damit
liegt auf dem zweiten Rechner kein voller Kontozugriff. Geht das Gerät
verloren, reicht es, den Schlüssel auf github.com zu löschen.

**3. Repository holen**

```
git clone https://github.com/applied-robotics-tub/applied-robotics-tub.github.io.git
cd applied-robotics-tub.github.io
```

Beim ersten Push fragt Git nach Benutzername und Passwort: der GitHub-Name
des Kontos, als Passwort der Schlüssel aus Schritt 2.

**4. Einstellungen setzen** (einmal pro Rechner)

```
git config pull.rebase true
git config user.name "<dein Name>"
git config user.email "<deine Mailadresse>"
```

`pull.rebase true` sorgt dafür, dass beim Holen keine unnötigen
Zusammenführungs-Commits entstehen.

## Der Ablauf bei jeder Sitzung

**Anfangen:**

```
git pull --rebase
```

**Aufhören — immer, auch bei halbfertiger Arbeit:**

```
git add -A
git commit -m "kurz, was geändert wurde"
git push
```

Nicht gepushte Arbeit blockiert den anderen Rechner. Lieber ein Commit mit
„Zwischenstand“ als gar keiner.

## Die eine wichtige Regel: nicht gleichzeitig

Abwechselnd an zwei Rechnern zu arbeiten ist problemlos. Gleichzeitig an
derselben Datei zu arbeiten erzeugt Konflikte, die von Hand aufgelöst werden
müssen. Im Zweifel: vorher pushen, dann den Rechner wechseln.

## Größere Umbauten auf einen Branch

Die Webseite lässt sich nicht lokal ansehen (das System-Ruby ist zu alt für
Jekyll). Der einzige Blick auf das Ergebnis ist die veröffentlichte Seite —
und veröffentlicht wird alles, was auf `main` landet.

Für alles, was mehr als eine Textänderung ist, deshalb:

```
git switch -c arm-animation      # Name frei wählbar
...arbeiten, committen, pushen...
```

Der Branch wird nicht veröffentlicht. Wenn die Arbeit fertig ist:

```
git switch main
git pull --rebase
git merge arm-animation
git push
git branch -d arm-animation
```

Erst dieser Push veröffentlicht. Kleine Korrekturen an Texten dürfen direkt
auf `main`, solange gerade nur ein Rechner daran arbeitet.

## Wenn es doch zum Konflikt kommt

```
git pull --rebase
```

meldet dann die betroffenen Dateien. In der Datei stehen beide Fassungen
zwischen `<<<<<<<` und `>>>>>>>`. Die gewünschte Fassung herstellen, die
Markierungen entfernen, dann:

```
git add <datei>
git rebase --continue
```

Wenn es unübersichtlich wird, bricht `git rebase --abort` alles folgenlos ab
und der Stand von vor dem Holen ist wieder da.

## Was nicht mitwandert

- Alles außerhalb dieses Ordners. Die Projektnotizen und Entwürfe unter
  `Outputs/` liegen in keinem Repository.
- Zwischendateien, Screenshots und Renderings, die beim Arbeiten entstehen.
- Die conda-Umgebung `lerobot` und alles, was zum Schachroboter gehört. Das
  ist ein eigenes, privates Repository.
- `werkzeuge/arm3d/node_modules`. Nach einem frischen Klon dort einmal
  `npm install` ausführen, falls das 3D-Skript neu gebaut werden soll.

## Nach dem Push

GitHub baut die Seite in ein bis drei Minuten. Den Stand prüfen:

```
gh api repos/applied-robotics-tub/applied-robotics-tub.github.io/pages/builds/latest --jq '.status, .commit'
```

Oder schlicht die Seite neu laden. Stylesheet und Skripte tragen eine
Versionsnummer aus der Bauzeit, der Browser zeigt also keine alten Fassungen.
