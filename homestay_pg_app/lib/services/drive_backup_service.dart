import 'dart:io';

import 'package:extension_google_sign_in_as_googleapis_auth/extension_google_sign_in_as_googleapis_auth.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'package:googleapis/drive/v3.dart' as drive;
import 'package:intl/intl.dart';

import '../config/google_drive_config.dart';

const driveBackupKeep = 7;
const _appFolderName = 'HomestayPGBackups';
const _driveScopes = [drive.DriveApi.driveFileScope];

class DriveBackupService {
  static var _initialized = false;

  static Future<void> ensureGoogleSignInInitialized() async {
    if (_initialized) return;
    if (GoogleDriveConfig.isConfigured) {
      await GoogleSignIn.instance.initialize(
        serverClientId: GoogleDriveConfig.serverClientId,
      );
    } else {
      await GoogleSignIn.instance.initialize();
    }
    _initialized = true;
  }

  Future<GoogleSignInAccount> _ensureSignedIn() async {
    await ensureGoogleSignInInitialized();
    if (!GoogleDriveConfig.isConfigured) {
      throw StateError(
        'Google Drive is not configured. Set GOOGLE_SERVER_CLIENT_ID '
        '(Web OAuth client ID) when building, or add to google_drive_config.dart. '
        'See README.',
      );
    }
    try {
      final light = await GoogleSignIn.instance.attemptLightweightAuthentication();
      if (light != null) return light;
      return await GoogleSignIn.instance.authenticate(scopeHint: _driveScopes);
    } on GoogleSignInException catch (e) {
      throw StateError('Google sign-in failed: ${e.description ?? e.code.name}');
    }
  }

  Future<void> signOut() async {
    await ensureGoogleSignInInitialized();
    await GoogleSignIn.instance.signOut();
  }

  Future<String> _ensureFolder(drive.DriveApi api) async {
    final listed = await api.files.list(
      q: "mimeType='application/vnd.google-apps.folder' and name='$_appFolderName' and trashed=false",
      spaces: 'drive',
      $fields: 'files(id,name)',
    );
    if (listed.files != null && listed.files!.isNotEmpty) {
      return listed.files!.first.id!;
    }
    final folder = drive.File()
      ..name = _appFolderName
      ..mimeType = 'application/vnd.google-apps.folder';
    final created = await api.files.create(folder);
    return created.id!;
  }

  Future<String?> lastSignedInEmail() async {
    await ensureGoogleSignInInitialized();
    final account = await GoogleSignIn.instance.attemptLightweightAuthentication();
    return account?.email;
  }

  Future<void> uploadBackupFile(File backupFile) async {
    final account = await _ensureSignedIn();
    final authz = await account.authorizationClient.authorizeScopes(_driveScopes);
    final client = authz.authClient(scopes: _driveScopes);
    final api = drive.DriveApi(client);
    final folderId = await _ensureFolder(api);

    final stamp = DateFormat('yyyyMMdd_HHmmss').format(DateTime.now());
    final driveFile = drive.File()
      ..name = 'homestay_$stamp.pgbackup'
      ..parents = [folderId];
    final media = drive.Media(
      backupFile.openRead(),
      await backupFile.length(),
      contentType: 'application/octet-stream',
    );
    await api.files.create(driveFile, uploadMedia: media);
    await _pruneDriveBackups(api, folderId);
    client.close();
  }

  Future<void> _pruneDriveBackups(drive.DriveApi api, String folderId) async {
    final listed = await api.files.list(
      q: "'$folderId' in parents and trashed=false",
      spaces: 'drive',
      orderBy: 'createdTime desc',
      $fields: 'files(id,name,createdTime)',
    );
    final files = listed.files ?? [];
    for (var i = driveBackupKeep; i < files.length; i++) {
      await api.files.delete(files[i].id!);
    }
  }
}
