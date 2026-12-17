import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import 'app_router.dart';
import 'config/brand_config.dart';
import 'services/drive_backup_service.dart';
import 'state/session_state.dart';
import 'theme/glass_theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  try {
    await DriveBackupService.ensureGoogleSignInInitialized();
  } catch (_) {
    // Drive backup optional until OAuth is configured.
  }
  final session = SessionState();
  await session.bootstrap();
  final router = createRouter(session);
  runApp(HomestayApp(session: session, router: router));
}

class HomestayApp extends StatelessWidget {
  const HomestayApp({super.key, required this.session, required this.router});

  final SessionState session;
  final GoRouter router;

  @override
  Widget build(BuildContext context) {
    return ChangeNotifierProvider.value(
      value: session,
      child: MaterialApp.router(
        title: BrandConfig.current.appName,
        theme: GlassTheme.theme,
        routerConfig: router,
        builder: (context, child) {
          return GlassPage(child: child ?? const SizedBox.shrink());
        },
      ),
    );
  }
}
