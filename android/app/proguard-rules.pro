# Capacitor brings its own rules for plugins.

# Google sign-in loads this part by name.
-if class androidx.credentials.CredentialManager
-keep class androidx.credentials.playservices.** { *; }

# Readable crash reports. The mapping file goes to Google Play inside the bundle.
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile

# The sign-in plugin can also do Facebook, which this app does not include.
-dontwarn com.facebook.**
