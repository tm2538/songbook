// i18n.js — the app's buttons and labels in English, Russian and Spanish.
// Each line below is: English, Russian, Spanish. Song titles and lyrics are never changed.
// {n}, {name} and so on are filled in by the app: keep them as they are.

const I18N = (() => {
  const LANGS = [["en", "English"], ["ru", "Русский"], ["es", "Español"]];

  const WORDS = [
    // Main page
    ["Songs for the soul", "Песни для души", "Canciones para el alma"],
    ["Songs", "Песни", "Canciones"],
    ["Voice clips", "Голосовые записи", "Clips de voz"],
    ["Set lists", "Сет-листы", "Repertorios"],
    ["Show", "Показать", "Mostrar"],
    ["All", "Все", "Todas"],
    ["New tag", "Новый тег", "Etiqueta nueva"],
    ["+ New tag", "+ Новый тег", "+ Etiqueta nueva"],
    ["New tag name", "Название нового тега", "Nombre de la etiqueta nueva"],
    ["Edit tags", "Изменить теги", "Editar etiquetas"],
    ["Order", "Порядок", "Orden"],
    ["A–Z", "А–Я", "A–Z"],
    ["Newest", "Новые", "Recientes"],
    ["No date", "Без даты", "Sin fecha"],
    ["from {name}", "от {name}", "de {name}"],
    ["Search title, artist or lyric", "Название, автор или слова", "Título, artista o letra"],
    ["Search songs", "Поиск песен", "Buscar canciones"],
    ["No songs match.", "Песни не найдены.", "No hay canciones que coincidan."],
    ["No voice clips match.", "Голосовые записи не найдены.", "No hay clips que coincidan."],
    ["Found in Songs: {n}", "Найдено в песнях: {n}", "Encontrado en Canciones: {n}"],
    ["Found in Voice clips: {n}", "Найдено в голосовых записях: {n}", "Encontrado en Clips de voz: {n}"],
    ["No songs yet. Tap the green + to add your first song, or the red button to record one.", "Песен пока нет. Нажмите зелёный +, чтобы добавить первую песню, или красную кнопку, чтобы записать её.", "Aún no hay canciones. Toca el + verde para añadir la primera, o el botón rojo para grabar una."],
    ["No voice clips yet. Tap the red button to record a new idea.", "Голосовых записей пока нет. Нажмите красную кнопку, чтобы записать новую идею.", "Aún no hay clips de voz. Toca el botón rojo para grabar una idea nueva."],
    ["Recordings with no lyrics yet. Add lyrics, chords or a link, and it moves to Songs.", "Записи, у которых пока нет слов. Добавьте слова, аккорды или ссылку, и запись перейдёт в «Песни».", "Grabaciones que aún no tienen letra. Añade letra, acordes o un enlace y pasará a Canciones."],
    ["Settings", "Настройки", "Ajustes"],
    ["Settings, sync & backup", "Настройки, синхронизация и копия", "Ajustes, sincronización y copia"],
    ["Record a new song now", "Записать новую песню", "Grabar una canción nueva"],
    ["Add song", "Новая песня", "Añadir canción"],
    ["Back", "Назад", "Atrás"],
    ["Home", "На главную", "Inicio"],
    ["Version {n}", "Версия {n}", "Versión {n}"],

    // Recording
    ["Recording a new song", "Запись новой песни", "Grabando una canción nueva"],
    ["Up to 10 minutes · about 2 MB a minute", "До 10 минут · около 2 МБ в минуту", "Hasta 10 minutos · unos 2 MB por minuto"],
    ["Stop & save", "Остановить и сохранить", "Parar y guardar"],
    ["Cancel", "Отмена", "Cancelar"],
    ["Throw away this recording?", "Удалить эту запись?", "¿Descartar esta grabación?"],
    ["New song", "Новая песня", "Canción nueva"],
    ["Recording", "Запись", "Grabación"],
    ["Couldn't start recording.", "Не удалось начать запись.", "No se pudo empezar a grabar."],
    ["Please allow the microphone.", "Разрешите доступ к микрофону.", "Permite el uso del micrófono."],
    ["Recording isn't available here. Open the app from its https address.", "Здесь запись недоступна. Откройте приложение по адресу https.", "Aquí no se puede grabar. Abre la app desde su dirección https."],
    ["Record new clip · max 2 min", "Новая запись · до 2 мин", "Grabar clip · máx. 2 min"],
    ["Recording…", "Идёт запись…", "Grabando…"],
    ["Name this clip", "Название записи", "Nombre de este clip"],
    ["Clip", "Запись", "Clip"],
    ["Add audio file (Voice Memos, mp3)", "Добавить аудиофайл (Диктофон, mp3)", "Añadir audio (Notas de Voz, mp3)"],
    ["From Voice Memos: open the recording, tap ⋯ → Share → Save to Files. Then tap “Add audio file” and pick it.", "Из Диктофона: откройте запись, нажмите ⋯ → Поделиться → Сохранить в Файлы. Затем нажмите «Добавить аудиофайл» и выберите её.", "Desde Notas de Voz: abre la grabación, toca ⋯ → Compartir → Guardar en Archivos. Luego toca «Añadir audio» y elígela."],
    ["This file is {size}. Add it anyway?", "Размер файла {size}. Всё равно добавить?", "Este archivo ocupa {size}. ¿Añadirlo de todos modos?"],

    // Clips on the song page
    ["up to 2 min each", "до 2 мин каждая", "hasta 2 min cada uno"],
    ["Play {name}", "Слушать: {name}", "Reproducir {name}"],
    ["This voice clip hasn't arrived on this device yet. Open the app with internet and it will download.", "Эта запись ещё не загрузилась на это устройство. Откройте приложение с интернетом, и она загрузится.", "Este clip aún no ha llegado a este dispositivo. Abre la app con internet y se descargará."],
    ["This clip can't be played. Close the app, open it again and try once more.", "Не удаётся воспроизвести запись. Закройте приложение, откройте снова и попробуйте ещё раз.", "Este clip no se puede reproducir. Cierra la app, ábrela otra vez e inténtalo de nuevo."],
    ["Rename", "Переименовать", "Renombrar"],
    ["Save file", "Сохранить файл", "Guardar archivo"],
    ["Delete", "Удалить", "Eliminar"],
    ["Clip name", "Название записи", "Nombre del clip"],
    ["Clip options", "Действия с записью", "Opciones del clip"],
    ["Delete the clip “{name}”?", "Удалить запись «{name}»?", "¿Eliminar el clip «{name}»?"],
    ["not downloaded yet", "ещё не загружена", "sin descargar"],

    // Settings
    ["Language", "Язык", "Idioma"],
    ["Changes the buttons and labels. Your songs stay as they are.", "Меняет кнопки и надписи. Песни остаются как есть.", "Cambia los botones y textos. Tus canciones quedan igual."],
    ["Look", "Оформление", "Aspecto"],
    ["Theme", "Тема", "Tema"],
    ["Auto", "Авто", "Auto"],
    ["Dark", "Тёмная", "Oscuro"],
    ["Light", "Светлая", "Claro"],
    ["Background pattern", "Узор на фоне", "Dibujo de fondo"],
    ["Sync between devices", "Синхронизация устройств", "Sincronizar dispositivos"],
    ["Syncing…", "Синхронизация…", "Sincronizando…"],
    ["Synced {when}", "Синхронизировано: {when}", "Sincronizado: {when}"],
    ["Not synced yet", "Ещё не синхронизировано", "Aún sin sincronizar"],
    ["just now", "только что", "ahora mismo"],
    ["{n} min ago", "{n} мин назад", "hace {n} min"],
    ["{n} h ago", "{n} ч назад", "hace {n} h"],
    ["Connected to {repo}. Songs sync when the app opens and a few seconds after each change.", "Подключено к {repo}. Песни синхронизируются при открытии приложения и через несколько секунд после каждого изменения.", "Conectado a {repo}. Las canciones se sincronizan al abrir la app y unos segundos después de cada cambio."],
    ["Sync now", "Синхронизировать", "Sincronizar ahora"],
    ["Disconnect", "Отключить", "Desconectar"],
    ["Stop syncing on this device? Songs stay on this device and in GitHub.", "Отключить синхронизацию на этом устройстве? Песни останутся здесь и в GitHub.", "¿Dejar de sincronizar este dispositivo? Las canciones quedan aquí y en GitHub."],
    ["GitHub user name", "Имя пользователя GitHub", "Usuario de GitHub"],
    ["Repository", "Репозиторий", "Repositorio"],
    ["Repository name", "Название репозитория", "Nombre del repositorio"],
    ["Access key (token)", "Ключ доступа (token)", "Clave de acceso (token)"],
    ["Connect", "Подключить", "Conectar"],
    ["Please fill in the user name and the access key.", "Введите имя пользователя и ключ доступа.", "Escribe el usuario y la clave de acceso."],
    ["Checking…", "Проверяю…", "Comprobando…"],
    ["Keep the same songs on your iPhone and Mac. Songs are kept in a private GitHub repository. Do this once on each device.", "Одни и те же песни на iPhone и Mac. Песни хранятся в закрытом репозитории GitHub. Сделайте это один раз на каждом устройстве.", "Las mismas canciones en tu iPhone y tu Mac. Se guardan en un repositorio privado de GitHub. Hazlo una vez en cada dispositivo."],
    ["The access key (token) isn't accepted. It may have a typo or have expired.", "Ключ доступа (token) не принят. Возможно, в нём опечатка или срок его действия истёк.", "La clave de acceso (token) no es válida. Puede tener un error o haber caducado."],
    ["The access key can't change this repository. Check it has Contents: Read and write.", "Этот ключ не может изменять репозиторий. Проверьте, что у него есть Contents: Read and write.", "La clave no puede cambiar este repositorio. Comprueba que tenga Contents: Read and write."],
    ["Repository not found. Check the user name and repository name, and that the key includes this repository.", "Репозиторий не найден. Проверьте имя пользователя, название репозитория и доступ ключа к нему.", "No se encontró el repositorio. Comprueba el usuario, el nombre y que la clave incluya este repositorio."],
    ["Changed on another device at the same moment.", "Изменено на другом устройстве в тот же момент.", "Se cambió en otro dispositivo al mismo tiempo."],
    ["GitHub answered with an error.", "GitHub ответил ошибкой.", "GitHub respondió con un error."],
    ["Couldn't reach GitHub.", "Нет связи с GitHub.", "No se pudo conectar con GitHub."],
    ["Couldn't reach GitHub. No internet.", "Нет связи с GitHub. Нет интернета.", "No se pudo conectar con GitHub. Sin internet."],
    ["This repository is public. Make it private first, so your songs stay yours.", "Этот репозиторий открыт для всех. Сначала сделайте его закрытым, чтобы песни видели только вы.", "Este repositorio es público. Hazlo privado primero, para que tus canciones sean solo tuyas."],
    ["Space used", "Занято места", "Espacio usado"],
    ["The app uses {used} of about {total} it may use on this device.", "Приложение занимает {used} из примерно {total}, доступных на этом устройстве.", "La app usa {used} de unos {total} que puede usar en este dispositivo."],
    ["New recordings take about 2 MB a minute.", "Новые записи занимают около 2 МБ в минуту.", "Las grabaciones nuevas ocupan unos 2 MB por minuto."],

    // Saving files and backup
    ["Save all as audio files", "Сохранить все как аудиофайлы", "Guardar todos como archivos"],
    ["Each clip is saved as its own file, named after the song. To save just one, open the song and tap ⋯ next to the clip.", "Каждая запись сохраняется отдельным файлом с названием песни. Чтобы сохранить одну, откройте песню и нажмите ⋯ рядом с записью.", "Cada clip se guarda en su propio archivo, con el nombre de la canción. Para guardar solo uno, abre la canción y toca ⋯ junto al clip."],
    ["Preparing…", "Подготовка…", "Preparando…"],
    ["No voice clips yet.", "Голосовых записей пока нет.", "Aún no hay clips de voz."],
    ["Tap again to save", "Нажмите ещё раз", "Toca otra vez"],
    ["Ready. Tap again, then choose “Save to Files”.", "Готово. Нажмите ещё раз и выберите «Сохранить в Файлы».", "Listo. Toca otra vez y elige «Guardar en Archivos»."],
    ["Saved: {n}", "Сохранено: {n}", "Guardado: {n}"],
    ["That couldn't be saved.", "Не удалось сохранить.", "No se pudo guardar."],
    ["Backup", "Резервная копия", "Copia de seguridad"],
    ["Save backup", "Сохранить копию", "Guardar copia"],
    ["Restore backup", "Восстановить из копии", "Restaurar copia"],
    ["Add songs from a backup", "Добавить песни из копии", "Añadir canciones de una copia"],
    ["“Restore” replaces everything. “Add songs” keeps your songs and adds the new ones next to them.", "«Восстановить» заменяет всё. «Добавить песни» сохраняет ваши песни и добавляет к ним новые.", "«Restaurar» reemplaza todo. «Añadir canciones» conserva las tuyas y suma las nuevas."],
    ["Restoring replaces ALL songs, set lists and voice clips on this device with the ones in the backup. Continue?", "Восстановление заменит ВСЕ песни, сет-листы и голосовые записи на этом устройстве теми, что в копии. Продолжить?", "Restaurar reemplaza TODAS las canciones, repertorios y clips de este dispositivo por los de la copia. ¿Continuar?"],
    ["Restored {n} songs.", "Восстановлено песен: {n}.", "Canciones restauradas: {n}."],
    ["That file couldn't be restored.", "Не удалось восстановить из этого файла.", "No se pudo restaurar ese archivo."],
    ["Added {n} songs.", "Добавлено песен: {n}.", "Canciones añadidas: {n}."],
    ["{n} were already here and stayed as they are.", "Уже были здесь и остались без изменений: {n}.", "Ya estaban aquí y quedaron igual: {n}."],
    ["That file couldn't be read.", "Не удалось прочитать этот файл.", "No se pudo leer ese archivo."],
    ["Not a Songs for the soul backup", "Это не резервная копия приложения «Песни для души»", "No es una copia de Canciones para el alma"],
    ["Time for a backup", "Пора сохранить копию", "Es hora de guardar una copia"],
    ["Last backup: {date}", "Последняя копия: {date}", "Última copia: {date}"],
    ["There is no backup from this device yet.", "С этого устройства копий ещё не было.", "Aún no hay ninguna copia de este dispositivo."],
    ["Later", "Позже", "Más tarde"],

    // Tags
    ["Tags", "Теги", "Etiquetas"],
    ["Rename or delete tags", "Переименовать или удалить теги", "Renombrar o eliminar etiquetas"],
    ["New name for “{tag}”", "Новое название для «{tag}»", "Nombre nuevo para «{tag}»"],
    ["Delete the tag “{tag}”?", "Удалить тег «{tag}»?", "¿Eliminar la etiqueta «{tag}»?"],
    ["Songs with this tag: {n}. The songs stay.", "Песен с этим тегом: {n}. Сами песни останутся.", "Canciones con esta etiqueta: {n}. Las canciones no se eliminan."],
    ["No tags yet.", "Тегов пока нет.", "Aún no hay etiquetas."],
    ["+ Add tag", "+ Добавить тег", "+ Añadir etiqueta"],

    // Song page
    ["Edit", "Изменить", "Editar"],
    ["Key", "Тональность", "Tono"],
    ["Capo", "Каподастр", "Cejilla"],
    ["No capo", "Без каподастра", "Sin cejilla"],
    ["Chords as they sound", "Аккорды, как звучат", "Acordes como suenan"],
    ["{shapes} shapes · sounds {key}", "Аппликатура {shapes} · звучит {key}", "Posiciones de {shapes} · suena en {key}"],
    ["Chord shapes for capo {n}", "Аппликатура с каподастром {n}", "Posiciones con cejilla {n}"],
    ["Show without capo", "Показать без каподастра", "Mostrar sin cejilla"],
    ["Smaller text", "Мельче", "Texto más pequeño"],
    ["Bigger text", "Крупнее", "Texto más grande"],
    ["Text size", "Размер текста", "Tamaño del texto"],
    ["Metronome", "Метроном", "Metrónomo"],
    ["Slower", "Медленнее", "Más lento"],
    ["Faster", "Быстрее", "Más rápido"],
    ["Speed", "Скорость", "Velocidad"],
    ["Stop", "Стоп", "Parar"],
    ["Auto-scroll", "Автопрокрутка", "Desplazar"],
    ["Repeat", "Повтор", "Repetir"],
    ["Back to top", "Наверх", "Volver arriba"],
    ["Shared by {name}", "Поделился(-ась): {name}", "Compartida por {name}"],
    ["Added {date}", "Добавлено {date}", "Añadida el {date}"],
    ["No lyrics yet. Tap Edit to add them.", "Слов пока нет. Нажмите «Изменить», чтобы добавить.", "Aún no hay letra. Toca Editar para añadirla."],
    ["This song isn't in the songbook.", "Этой песни нет в песеннике.", "Esta canción no está en el cancionero."],
    ["Back to songs", "К песням", "Volver a las canciones"],
    ["Something went wrong:", "Что-то пошло не так:", "Algo salió mal:"],
    ["Notes", "Заметки", "Notas"],
    ["Previous", "Назад", "Anterior"],
    ["Next", "Дальше", "Siguiente"],
    ["{n} of {total}", "{n} из {total}", "{n} de {total}"],

    // Add / edit song
    ["Edit song", "Изменить песню", "Editar canción"],
    ["Save", "Сохранить", "Guardar"],
    ["Title", "Название", "Título"],
    ["Artist", "Автор", "Artista"],
    ["None", "Нет", "Sin"],
    ["Capo fret", "Лад каподастра", "Traste de la cejilla"],
    ["BPM", "BPM", "BPM"],
    ["Shared / gifted by", "Кто поделился", "Compartida por"],
    ["Shared or gifted by", "Кто поделился или подарил", "Compartida o regalada por"],
    ["Who shared it", "Имя", "Quién la compartió"],
    ["Date added", "Дата добавления", "Fecha"],
    ["Links", "Ссылки", "Enlaces"],
    ["Link", "Ссылка", "Enlace"],
    ["Paste a link (YouTube, Spotify, chords…)", "Вставьте ссылку (YouTube, Spotify…)", "Pega un enlace (YouTube, Spotify…)"],
    ["Add link", "Добавить", "Añadir"],
    ["Remove link", "Убрать ссылку", "Quitar enlace"],
    ["Chords in this song", "Аккорды в этой песне", "Acordes de esta canción"],
    ["Ex:", "Пример:", "Ej.:"],
    ["Type the chords once, like Am C G F. While you write the lyrics they show as buttons on top of the keyboard: tap one to put it in.", "Напишите аккорды один раз, например Am C G F. Когда вы пишете слова, они появятся кнопками над клавиатурой: нажмите, чтобы вставить.", "Escribe los acordes una vez, como Am C G F. Mientras escribes la letra aparecen como botones sobre el teclado: toca uno para ponerlo."],
    ["Lyrics & chords", "Слова и аккорды", "Letra y acordes"],
    ["Lyrics and chords", "Слова песни и аккорды", "Letra con acordes"],
    ["Put chords in [brackets] before the word, like <b>[G]Amazing [G7]grace</b>, or paste chords on the line above the words. Section names go on their own line, like <b>[Chorus]</b>. Changing the Key moves all the chords.", "Ставьте аккорды в [скобках] перед словом, например <b>[G]Amazing [G7]grace</b>, или вставьте строку с аккордами над словами. Названия частей пишите на отдельной строке, например <b>[Припев]</b>. Если изменить тональность, сдвинутся все аккорды.", "Pon los acordes entre [corchetes] antes de la palabra, como <b>[G]Amazing [G7]grace</b>, o pega los acordes en la línea de arriba. Los nombres de las partes van en su propia línea, como <b>[Coro]</b>. Al cambiar el tono se mueven todos los acordes."],
    ["Anything to remember about this song", "Что важно помнить об этой песне", "Algo que recordar de esta canción"],
    ["All chords moved up {steps} ({from} → {to}). Tap Save to keep it.", "Все аккорды подняты на {steps} ({from} → {to}). Нажмите «Сохранить».", "Todos los acordes subieron {steps} ({from} → {to}). Toca Guardar para conservarlo."],
    ["All chords moved down {steps} ({from} → {to}). Tap Save to keep it.", "Все аккорды опущены на {steps} ({from} → {to}). Нажмите «Сохранить».", "Todos los acordes bajaron {steps} ({from} → {to}). Toca Guardar para conservarlo."],
    ["Chords", "Аккорды", "Acordes"],
    ["Add chords in “Chords in this song”", "Добавьте аккорды в «Аккорды в этой песне»", "Añade acordes en «Acordes de esta canción»"],
    ["Delete song", "Удалить песню", "Eliminar canción"],
    ["Delete “{title}” and its voice clips? This can't be undone.", "Удалить «{title}» и её голосовые записи? Это нельзя отменить.", "¿Eliminar «{title}» y sus clips de voz? No se puede deshacer."],
    ["Leave without saving your changes?", "Выйти без сохранения изменений?", "¿Salir sin guardar los cambios?"],
    ["The song couldn't be saved.", "Не удалось сохранить песню.", "No se pudo guardar la canción."],
    ["The voice clip “{name}” can't be read. Close the app, open it again and try once more. If it doesn't help, delete that clip.", "Не удаётся прочитать запись «{name}». Закройте приложение, откройте снова и попробуйте ещё раз. Если не поможет, удалите эту запись.", "No se puede leer el clip «{name}». Cierra la app, ábrela otra vez e inténtalo de nuevo. Si no funciona, elimina ese clip."],
    ["Please give the song a title.", "Введите название песни.", "Ponle un título a la canción."],
    ["Please stop the recording first.", "Сначала остановите запись.", "Primero para la grabación."],

    // Set lists
    ["+ New set", "+ Новый сет", "+ Nuevo"],
    ["New set", "Новый сет", "Repertorio nuevo"],
    ["Edit set", "Изменить сет", "Editar repertorio"],
    ["Upcoming", "Предстоящие", "Próximos"],
    ["Past", "Прошедшие", "Pasados"],
    ["No upcoming shows. Tap “+ New set” to plan one.", "Предстоящих выступлений нет. Нажмите «+ Новый сет», чтобы добавить.", "No hay conciertos próximos. Toca «+ Nuevo» para preparar uno."],
    ["Untitled set", "Сет без названия", "Repertorio sin título"],
    ["+{n} more", "ещё {n}", "+{n} más"],
    ["Open to reuse as a new set", "Откройте, чтобы использовать снова", "Ábrelo para usarlo de nuevo"],
    ["This set list no longer exists.", "Этого сет-листа больше нет.", "Este repertorio ya no existe."],
    ["This set has no songs yet.", "В этом сете пока нет песен.", "Este repertorio aún no tiene canciones."],
    ["Perform set", "Выступление", "Tocar"],
    ["+ Songs", "+ Песни", "+ Canciones"],
    ["+ Set break", "+ Перерыв", "+ Descanso"],
    ["Set break", "Перерыв", "Descanso"],
    ["Reuse as new set", "Использовать снова", "Usar de nuevo"],
    ["Drag ≡ to reorder · Tap a song to open it", "Тяните ≡, чтобы изменить порядок · Нажмите на песню, чтобы открыть", "Arrastra ≡ para ordenar · Toca una canción para abrirla"],
    ["Remove from set", "Убрать из сета", "Quitar del repertorio"],
    ["Drag to reorder", "Перетащите, чтобы изменить порядок", "Arrastra para ordenar"],
    ["No songs yet. Tap “+ Songs” to add some.", "Песен пока нет. Нажмите «+ Песни», чтобы добавить.", "Aún no hay canciones. Toca «+ Canciones» para añadir."],
    ["Add songs", "Добавить песни", "Añadir canciones"],
    ["Add songs on the Songs tab first.", "Сначала добавьте песни на вкладке «Песни».", "Primero añade canciones en la pestaña Canciones."],
    ["Done", "Готово", "Listo"],
    ["Show name", "Название выступления", "Nombre del concierto"],
    ["Date", "Дата", "Fecha"],
    ["Venue", "Место", "Lugar"],
    ["Delete set", "Удалить сет", "Eliminar repertorio"],
    ["Delete the set “{name}”? The songs stay in the songbook.", "Удалить сет «{name}»? Песни останутся в песеннике.", "¿Eliminar el repertorio «{name}»? Las canciones se quedan en el cancionero."]
  ];

  // Words that change with the number: 1 песня, 2 песни, 5 песен.
  const COUNTED = {
    "song": { en: ["song", "songs"], ru: ["песня", "песни", "песен"], es: ["canción", "canciones"] },
    "clip": { en: ["voice clip", "voice clips"], ru: ["запись", "записи", "записей"], es: ["clip de voz", "clips de voz"] },
    "file": { en: ["file", "files"], ru: ["файл", "файла", "файлов"], es: ["archivo", "archivos"] },
    "break": { en: ["break", "breaks"], ru: ["перерыв", "перерыва", "перерывов"], es: ["descanso", "descansos"] },
    "half step": { en: ["half step", "half steps"], ru: ["полутон", "полутона", "полутонов"], es: ["semitono", "semitonos"] }
  };

  const TABLE = { ru: new Map(WORDS.map((w) => [w[0], w[1]])), es: new Map(WORDS.map((w) => [w[0], w[2]])) };

  function lang() {
    const l = localStorage.getItem("lang");
    return l === "ru" || l === "es" ? l : "en";
  }
  function setLang(l) {
    localStorage.setItem("lang", l);
    document.documentElement.lang = lang();
  }
  document.documentElement.lang = lang();

  // For dates: the device's own way of writing them when it's in the same language.
  function locale() {
    return (navigator.language || "").startsWith(lang()) ? navigator.language : lang();
  }

  // tr("Save") → "Сохранить". Text that isn't in the list stays as it is.
  function tr(text, fill = {}) {
    const words = TABLE[lang()];
    const out = (words && words.get(text)) || text;
    return out.replace(/\{(\w+)\}/g, (m, name) => (name in fill ? fill[name] : m));
  }

  // many(5, "song") → "5 songs", "5 песен", "5 canciones"
  function many(n, word) {
    const forms = COUNTED[word][lang()];
    let i = n === 1 ? 0 : 1;
    if (lang() === "ru") {
      const ten = n % 10, hundred = n % 100;
      i = ten === 1 && hundred !== 11 ? 0 : ten >= 2 && ten <= 4 && (hundred < 12 || hundred > 14) ? 1 : 2;
    }
    return n + " " + forms[i];
  }

  return { LANGS, WORDS, lang, setLang, locale, tr, many };
})();
const tr = I18N.tr;
const many = I18N.many;
