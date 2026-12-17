/// Google **Web application** OAuth client ID — used as [serverClientId] on Android
/// for Google Sign-In + Drive. The **Android** client ID is only registered in
/// Google Cloud Console (package + SHA-1); it is not pasted into this file.
class GoogleDriveConfig {
  static const String serverClientId = String.fromEnvironment(
    'GOOGLE_SERVER_CLIENT_ID',
    defaultValue:
        '1065919782668-lbp0coutieliauqh9a1srgb22q00fboi.apps.googleusercontent.com',
  );

  /// Registered in Cloud Console only (package + SHA-1). Reference for support docs.
  static const String androidClientIdReference =
      '1065919782668-gtglslp2525b4enku9hele6coo22qtvk.apps.googleusercontent.com';

  static bool get isConfigured => serverClientId.isNotEmpty;
}
