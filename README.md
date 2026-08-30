# دیجینو

اسکلت نسخه اول اپلیکیشن اندروید پیام‌رسان دیجینو با Expo/React Native.

## وضعیت فعلی

- رابط فارسی و راست‌چین
- ورود و ثبت‌نام نمایشی با ایمیل
- فهرست گفتگوها با ظاهر تیره مشابه نمونه‌های ارسالی
- صفحه گفت‌وگوی اولیه
- مخاطبین
- حساب کاربری و تغییر حالت روشن/تیره
- ساختار مناسب برای اتصال به API و بک‌اند واقعی

ورود فعلاً نمایشی است و هنوز به سرویس احراز هویت یا دیتابیس وصل نشده. برای نسخه عملیاتی، API، ایمیل تأیید، ذخیره‌سازی فایل، WebSocket و رمزنگاری باید در بک‌اند اضافه شوند.

## اجرا

پس از نصب Node.js و وابستگی‌ها:

```bash
npm.cmd install
npm.cmd start
```

برای ساخت APK مستقل بدون Android Studio می‌توانی از EAS Build استفاده کنی:

```bash
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile preview
```

بعد از پایان ساخت، EAS یک لینک دانلود APK می‌دهد. برای این روش به حساب Expo نیاز است. تنظیمات پروژه در `eas.json` طوری قرار داده شده که پروفایل `preview` خروجی APK بسازد.

برای ساخت APK کاملاً محلی، Android Studio، Android SDK و JDK لازم است. در وضعیت فعلی این ابزارها روی PATH سیستم شناسایی نشدند.

## ساخت APK با Codemagic

فایل `codemagic.yaml` در ریشه پروژه قرار دارد و workflow آن APK مستقل
(`assembleRelease`) می‌سازد؛ بنابراین برای اجرای برنامه روی گوشی به Metro یا
کامپیوتر توسعه‌دهنده نیاز ندارد. برای استفاده:

1. یک repository خالی در GitHub بساز.
2. در PowerShell از ریشه پروژه اجرا کن:

   ```powershell
   git add .
   git commit -m "Prepare Digino Android APK build"
   git branch -M main
   git remote add origin https://github.com/USERNAME/digino-messenger.git
   git push -u origin main
   ```

   مقدار `USERNAME` و نام repository را با اطلاعات GitHub خودت جایگزین کن.
3. در Codemagic با GitHub وارد شو، GitHub App را نصب کن و repository را به حساب
   شخصی Codemagic اضافه کن.
4. workflow با نام `digino-android-apk` را انتخاب و Build را شروع کن.
5. پس از موفقیت، از بخش Artifacts فایل APK داخل پوشه release را دانلود کن و روی گوشی
   نصب کن.
