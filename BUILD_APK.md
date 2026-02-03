# Сборка Nikigram в APK для Android

## Требования

Перед сборкой APK убедитесь, что установлены:

1. **Java Development Kit (JDK) 11+**
   - Скачайте с https://www.oracle.com/java/technologies/downloads/
   - Или используйте OpenJDK

2. **Android SDK**
   - Скачайте Android Studio с https://developer.android.com/studio
   - Или установите Android SDK Command-line Tools

3. **Gradle** (обычно идет с Android Studio)

## Установка

### Шаг 1: Установите Java

```bash
# Проверьте, установлена ли Java
java -version
```

Должна вывести версию 11 или выше.

### Шаг 2: Установите Android SDK

Скачайте Android Studio и установите его. Во время установки выберите:
- Android SDK
- Android SDK Platform
- Android Virtual Device (опционально)

### Шаг 3: Установите переменные окружения

Добавьте в переменные окружения Windows:

```
JAVA_HOME = C:\Program Files\Java\jdk-11.0.x (или путь к вашей Java)
ANDROID_HOME = C:\Users\YourUsername\AppData\Local\Android\Sdk
```

Добавьте в PATH:
```
%JAVA_HOME%\bin
%ANDROID_HOME%\tools
%ANDROID_HOME%\platform-tools
```

## Сборка APK

### Способ 1: Debug APK (для тестирования)

```bash
cd nikigram/android
./gradlew assembleDebug
```

APK файл будет в: `android/app/build/outputs/apk/debug/app-debug.apk`

### Способ 2: Release APK (для распространения)

```bash
cd nikigram/android
./gradlew assembleRelease
```

APK файл будет в: `android/app/build/outputs/apk/release/app-release.apk`

## Подписание APK (для Release)

Для распространения в Google Play нужно подписать APK:

```bash
# Создайте ключ (один раз)
keytool -genkey -v -keystore nikigram.keystore -keyalg RSA -keysize 2048 -validity 10000 -alias nikigram

# Подпишите APK
jarsigner -verbose -sigalg SHA1withRSA -digestalg SHA1 -keystore nikigram.keystore app-release.apk nikigram
```

## Установка на устройство

### Способ 1: Через Android Studio

1. Откройте Android Studio
2. Подключите Android устройство
3. Нажмите Run → Run 'app'

### Способ 2: Через команду

```bash
adb install app-debug.apk
```

## Загрузка в Google Play

1. Создайте аккаунт разработчика на https://play.google.com/console
2. Создайте новое приложение
3. Загрузите подписанный Release APK
4. Заполните информацию о приложении
5. Отправьте на проверку

## Решение проблем

### Ошибка: "JAVA_HOME not set"
```bash
# Установите JAVA_HOME
set JAVA_HOME=C:\Program Files\Java\jdk-11.0.x
```

### Ошибка: "Android SDK not found"
```bash
# Установите ANDROID_HOME
set ANDROID_HOME=C:\Users\YourUsername\AppData\Local\Android\Sdk
```

### Ошибка при сборке Gradle
```bash
# Очистите кэш
cd android
./gradlew clean
./gradlew assembleDebug
```

## Структура проекта

```
nikigram/
├── www/                    - Web assets (HTML, CSS, JS)
├── android/                - Android проект
│   ├── app/
│   │   ├── src/
│   │   │   └── main/
│   │   │       ├── assets/
│   │   │       │   └── public/  - Web файлы
│   │   │       └── AndroidManifest.xml
│   │   └── build.gradle
│   └── build.gradle
├── capacitor.config.ts     - Capacitor конфигурация
└── package.json
```

## Готово!

После сборки вы получите APK файл, который можно:
- Установить на Android устройство
- Загрузить в Google Play
- Распространять пользователям

Наслаждайтесь! 🚀
