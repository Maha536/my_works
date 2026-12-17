import 'dart:io';

import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../config/google_drive_config.dart';
import '../../data/models/models.dart';
import '../../services/backup_service.dart';
import '../../services/drive_backup_service.dart';
import '../../services/message_template_service.dart';
import '../../state/session_state.dart';

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  final _backupService = BackupService();
  final _driveService = DriveBackupService();
  List<File> _localBackups = [];
  var _busy = false;

  @override
  void initState() {
    super.initState();
    _refreshBackups();
  }

  Future<void> _refreshBackups() async {
    final files = await _backupService.listLocalBackups();
    if (mounted) setState(() => _localBackups = files);
  }

  Future<String?> _askPassphrase({required String title}) async {
    final ctrl = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(title),
        content: TextField(
          controller: ctrl,
          obscureText: true,
          decoration: const InputDecoration(labelText: 'Backup passphrase'),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('OK')),
        ],
      ),
    );
    if (ok != true || ctrl.text.trim().length < 6) return null;
    return ctrl.text.trim();
  }

  Future<void> _localBackup() async {
    final pass = await _askPassphrase(title: 'Create local backup');
    if (pass == null) return;
    setState(() => _busy = true);
    try {
      final file = await _backupService.createEncryptedBackup(pass);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Saved ${file.path.split(Platform.pathSeparator).last}')),
      );
      await _refreshBackups();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _restoreLocal(File file) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Replace all data?'),
        content: const Text('This will replace current data with the backup.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Restore')),
        ],
      ),
    );
    if (confirm != true) return;
    final pass = await _askPassphrase(title: 'Restore backup');
    if (pass == null) return;
    setState(() => _busy = true);
    try {
      await _backupService.restoreFromEncryptedFile(file, pass);
      if (!mounted) return;
      await context.read<SessionState>().bootstrap();
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Restored. Restart app if lists look stale.')),
      );
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _importFile() async {
    final result = await FilePicker.platform.pickFiles(
      type: FileType.custom,
      allowedExtensions: ['pgbackup'],
    );
    if (result == null || result.files.single.path == null) return;
    await _restoreLocal(File(result.files.single.path!));
  }

  Future<void> _driveBackup() async {
    final pass = await _askPassphrase(title: 'Backup to Google Drive');
    if (pass == null) return;
    setState(() => _busy = true);
    try {
      final file = await _backupService.createEncryptedBackup(pass);
      await _driveService.uploadBackupFile(file);
      if (!mounted) return;
      final email = await _driveService.lastSignedInEmail();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Uploaded to Drive (${email ?? 'Google account'})')),
      );
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Drive backup failed: $e')),
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _editDepositPolicy() async {
    final session = context.read<SessionState>();
    final s = session.settings;
    if (s == null) return;
    final daysCtrl = TextEditingController(text: '${s.noticeMinDays}');
    final pctCtrl = TextEditingController(text: '${(s.depositRefundPercent * 100).toStringAsFixed(0)}');
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Deposit policy'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: daysCtrl,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(labelText: 'Min notice days for refund'),
            ),
            TextField(
              controller: pctCtrl,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(labelText: 'Refund % of deposit'),
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Save')),
        ],
      ),
    );
    if (ok != true) return;
    await session.repository.updateDepositPolicy(
      noticeMinDays: int.tryParse(daysCtrl.text) ?? 30,
      depositRefundPercent: (double.tryParse(pctCtrl.text) ?? 50) / 100,
    );
    await session.bootstrap();
  }

  @override
  Widget build(BuildContext context) {
    final session = context.watch<SessionState>();
    final settings = session.settings;
    return Stack(
      children: [
        ListView(
          children: [
            ListTile(
              title: const Text('Company'),
              subtitle: Text(settings?.companyName ?? '—'),
            ),
            ListTile(
              title: const Text('Rent due window'),
              subtitle: Text(
                settings == null
                    ? '1st – 10th'
                    : '${settings.rentDueStartDay} – ${settings.rentDueEndDay}',
              ),
            ),
            ListTile(
              title: const Text('Deposit / notice policy'),
              subtitle: settings == null
                  ? null
                  : Text(
                      '≥${settings.noticeMinDays} days → '
                      '${(settings.depositRefundPercent * 100).toStringAsFixed(0)}% refund (suggested)',
                    ),
              trailing: const Icon(Icons.edit),
              onTap: _editDepositPolicy,
            ),
            ListTile(
              title: const Text('Branch PG type'),
              subtitle: Text(session.currentBranch?.pgType.label ?? 'Select a branch'),
              trailing: const Icon(Icons.edit),
              onTap: _editBranchPgType,
            ),
            ListTile(
              title: const Text('WhatsApp message templates'),
              subtitle: const Text('Rent reminder, birthday — use {name}, {room}, {amount}, {period}, {company}'),
              trailing: const Icon(Icons.chat_outlined),
              onTap: _editMessageTemplates,
            ),
            const Divider(),
            ListTile(
              title: const Text('Local backup now'),
              subtitle: const Text('Encrypted .pgbackup (keeps last 3)'),
              trailing: const Icon(Icons.save),
              onTap: _busy ? null : _localBackup,
            ),
            ListTile(
              title: const Text('Import backup file'),
              trailing: const Icon(Icons.upload_file),
              onTap: _busy ? null : _importFile,
            ),
            ListTile(
              title: const Text('Google Drive backup'),
              subtitle: Text(
                GoogleDriveConfig.isConfigured
                    ? 'Sign in when uploading'
                    : 'Set GOOGLE_SERVER_CLIENT_ID (see README)',
              ),
              trailing: const Icon(Icons.cloud_upload),
              onTap: _busy ? null : _driveBackup,
            ),
            for (final f in _localBackups)
              ListTile(
                title: Text(f.path.split(Platform.pathSeparator).last),
                subtitle: Text(f.lastModifiedSync().toLocal().toString()),
                onTap: _busy ? null : () => _restoreLocal(f),
              ),
            const Divider(),
            ListTile(
              title: const Text('Add branch'),
              trailing: const Icon(Icons.add),
              onTap: () => _addBranch(context),
            ),
          ],
        ),
        if (_busy)
          const ColoredBox(
            color: Color(0x44000000),
            child: Center(child: CircularProgressIndicator()),
          ),
      ],
    );
  }

  Future<void> _editBranchPgType() async {
    final session = context.read<SessionState>();
    final branch = session.currentBranch;
    if (branch == null) return;
    var selected = branch.pgType;
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => StatefulBuilder(
        builder: (context, setLocal) => AlertDialog(
          title: Text('PG type · ${branch.name}'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              for (final t in PgType.values)
                RadioListTile<PgType>(
                  title: Text(t.label),
                  value: t,
                  groupValue: selected,
                  onChanged: (v) => setLocal(() => selected = v ?? selected),
                ),
            ],
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
            FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Save')),
          ],
        ),
      ),
    );
    if (ok != true) return;
    await session.repository.updateBranchPgType(branch.id, selected);
    await session.refreshBranches();
  }

  Future<void> _editMessageTemplates() async {
    final svc = MessageTemplateService();
    final rentCtrl = TextEditingController(
      text: await svc.getTemplate('rent_reminder'),
    );
    final bdayCtrl = TextEditingController(
      text: await svc.getTemplate('birthday'),
    );
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Message templates'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(
                controller: rentCtrl,
                maxLines: 4,
                decoration: const InputDecoration(
                  labelText: 'Rent reminder',
                  border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: bdayCtrl,
                maxLines: 3,
                decoration: const InputDecoration(
                  labelText: 'Birthday wish',
                  border: OutlineInputBorder(),
                ),
              ),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Save')),
        ],
      ),
    );
    if (ok != true) return;
    await svc.saveTemplate('rent_reminder', rentCtrl.text.trim());
    await svc.saveTemplate('birthday', bdayCtrl.text.trim());
  }

  Future<void> _addBranch(BuildContext context) async {
    final nameCtrl = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('New branch'),
        content: TextField(
          controller: nameCtrl,
          decoration: const InputDecoration(labelText: 'Branch name'),
          autofocus: true,
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Add')),
        ],
      ),
    );
    if (ok != true || nameCtrl.text.trim().isEmpty) return;
    if (!context.mounted) return;
    final session = context.read<SessionState>();
    await session.repository.insertBranch(name: nameCtrl.text.trim());
    await session.refreshBranches();
  }
}
