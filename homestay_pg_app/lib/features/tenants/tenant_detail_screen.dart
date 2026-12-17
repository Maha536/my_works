import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';

import '../../data/models/models.dart';
import '../../state/session_state.dart';
import '../../services/message_template_service.dart';
import '../../utils/whatsapp_launcher.dart';

class TenantDetailScreen extends StatefulWidget {
  const TenantDetailScreen({super.key, required this.assignmentId});

  final int assignmentId;

  @override
  State<TenantDetailScreen> createState() => _TenantDetailScreenState();
}

class _TenantDetailScreenState extends State<TenantDetailScreen> {
  Map<String, Object?>? _detail;
  List<RentLedgerRow> _ledger = [];
  List<Map<String, Object?>> _depositLedger = [];
  var _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final session = context.read<SessionState>();
    final detail = await session.repository.assignmentDetail(widget.assignmentId);
    final ledger = detail == null
        ? <RentLedgerRow>[]
        : await session.repository.ledgerForAssignment(widget.assignmentId);
    final deposits = detail == null
        ? <Map<String, Object?>>[]
        : await session.repository.depositLedgerForAssignment(widget.assignmentId);
    if (!mounted) return;
    setState(() {
      _detail = detail;
      _ledger = ledger;
      _depositLedger = deposits;
      _loading = false;
    });
  }

  Future<void> _sendCustomWhatsApp() async {
    final d = _detail!;
    final customCtrl = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Custom WhatsApp message'),
        content: TextField(
          controller: customCtrl,
          maxLines: 5,
          decoration: const InputDecoration(border: OutlineInputBorder()),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Send')),
        ],
      ),
    );
    if (ok != true) return;
    await openWhatsAppChat(phone: d['phone'] as String, message: customCtrl.text);
  }

  Future<void> _submitNotice() async {
    final detail = _detail!;
    final noticeCtrl = TextEditingController(text: DateFormat('yyyy-MM-dd').format(DateTime.now()));
    final vacateCtrl = TextEditingController(
      text: DateFormat('yyyy-MM-dd').format(DateTime.now().add(const Duration(days: 30))),
    );
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Vacate notice'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: noticeCtrl,
              decoration: const InputDecoration(labelText: 'Notice date (yyyy-MM-dd)'),
            ),
            TextField(
              controller: vacateCtrl,
              decoration: const InputDecoration(labelText: 'Planned vacate date'),
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Save')),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    final notice = DateTime.tryParse(noticeCtrl.text);
    final vacate = DateTime.tryParse(vacateCtrl.text);
    if (notice == null || vacate == null) return;
    final session = context.read<SessionState>();
    await session.repository.submitNotice(
      assignmentId: widget.assignmentId,
      bedId: detail['bed_id'] as int,
      noticeDate: notice,
      plannedVacateDate: vacate,
    );
    await _load();
  }

  Future<void> _completeVacate() async {
    final detail = _detail!;
    final settings = context.read<SessionState>().settings;
    final deposit = (detail['deposit_paid'] as num).toDouble();
    final noticeStr = detail['notice_date'] as String?;
    final plannedStr = detail['planned_vacate_date'] as String?;
    double suggested = 0;
    if (noticeStr != null && plannedStr != null && settings != null) {
      suggested = context.read<SessionState>().repository.suggestedDepositRefund(
            depositPaid: deposit,
            noticeDate: DateTime.parse(noticeStr),
            plannedVacateDate: DateTime.parse(plannedStr),
            noticeMinDays: settings.noticeMinDays,
            refundPercent: settings.depositRefundPercent,
          );
    }
    final refundCtrl = TextEditingController(text: suggested.toStringAsFixed(0));
    final adjustCtrl = TextEditingController(text: '0');
    final notesCtrl = TextEditingController();
    final vacateCtrl = TextEditingController(text: DateFormat('yyyy-MM-dd').format(DateTime.now()));

    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Vacate & settlement'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text('Suggested deposit refund: ₹${suggested.toStringAsFixed(0)}'),
              TextField(
                controller: vacateCtrl,
                decoration: const InputDecoration(labelText: 'Actual vacate date'),
              ),
              TextField(
                controller: refundCtrl,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(labelText: 'Deposit refund amount'),
              ),
              TextField(
                controller: adjustCtrl,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(
                  labelText: 'Other adjustments (+charge / −discount)',
                ),
              ),
              TextField(
                controller: notesCtrl,
                decoration: const InputDecoration(labelText: 'Notes'),
                maxLines: 3,
              ),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Vacate')),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    final session = context.read<SessionState>();
    await session.repository.completeVacate(
      assignmentId: widget.assignmentId,
      bedId: detail['bed_id'] as int,
      vacateDate: DateTime.tryParse(vacateCtrl.text) ?? DateTime.now(),
      depositRefundAmount: double.tryParse(refundCtrl.text) ?? 0,
      settlementAdjustments: double.tryParse(adjustCtrl.text) ?? 0,
      settlementNotes: notesCtrl.text.trim().isEmpty ? null : notesCtrl.text.trim(),
    );
    if (!mounted) return;
    context.pop();
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return Scaffold(
        appBar: AppBar(title: const Text('Tenant')),
        body: const Center(child: CircularProgressIndicator()),
      );
    }
    if (_detail == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Tenant')),
        body: const Center(child: Text('Not found')),
      );
    }
    final d = _detail!;
    final status = d['status'] as String;
    final canVacate = status == 'active' || status == 'notice_period';
    final isNotice = status == 'notice_period';

    return Scaffold(
      appBar: AppBar(
        title: Text(d['full_name'] as String),
        actions: [
          IconButton(
            icon: const Icon(Icons.chat),
            onPressed: () => openWhatsAppChat(
              phone: d['phone'] as String,
              message: 'Hello ${d['full_name']},',
            ),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text('Room ${d['room_number']} · Bed ${d['bed_code']}'),
          Text('Phone: ${d['phone']}'),
          Text('Rent: ₹${(d['monthly_rent'] as num).toStringAsFixed(0)}/mo'),
          Text('Security deposit (on file): ₹${(d['deposit_paid'] as num).toStringAsFixed(0)}'),
          if (d['dob'] != null)
            Text('DOB: ${MessageTemplateService.formatDob(DateTime.tryParse(d['dob'] as String))}'),
          if (d['id_type'] != null || d['id_number'] != null)
            Text('ID: ${d['id_type'] ?? ''} ${d['id_number'] ?? ''}'),
          if (d['work_company'] != null) Text('Work: ${d['work_company']}'),
          if (d['work_address'] != null) Text('Work address: ${d['work_address']}'),
          if (d['permanent_address'] != null) Text('Home: ${d['permanent_address']}'),
          Text('Status: $status'),
          if (d['planned_vacate_date'] != null)
            Text('Planned vacate: ${d['planned_vacate_date']}'),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            children: [
              FilledButton.tonal(
                onPressed: _sendCustomWhatsApp,
                child: const Text('Custom WhatsApp'),
              ),
              FilledButton.tonal(
                onPressed: () async {
                  final session = context.read<SessionState>();
                  final svc = MessageTemplateService();
                  final msg = await svc.birthdayMessage(
                    tenantName: d['full_name'] as String,
                    companyName: session.settings?.companyName,
                  );
                  await openWhatsAppChat(phone: d['phone'] as String, message: msg);
                },
                child: const Text('Birthday template'),
              ),
            ],
          ),
          const SizedBox(height: 16),
          Text('Deposit history', style: Theme.of(context).textTheme.titleMedium),
          if (_depositLedger.isEmpty)
            const Text('No deposit entries yet.')
          else
            for (final e in _depositLedger)
              ListTile(
                dense: true,
                title: Text('${e['event_type']} · ₹${(e['amount'] as num).toStringAsFixed(0)}'),
                subtitle: Text('${e['event_date']} ${e['note'] ?? ''}'),
              ),
          const SizedBox(height: 16),
          Text('Rent ledger', style: Theme.of(context).textTheme.titleMedium),
          for (final row in _ledger)
            ListTile(
              dense: true,
              title: Text(row.periodYyyyMm),
              subtitle: Text(
                'Due ₹${row.dueAmount.toStringAsFixed(0)} · '
                'Got ₹${row.receivedAmount.toStringAsFixed(0)} · ${row.status.name}',
              ),
            ),
          const SizedBox(height: 24),
          if (canVacate && !isNotice)
            FilledButton.tonal(
              onPressed: _submitNotice,
              child: const Text('Record vacate notice'),
            ),
          if (isNotice)
            FilledButton(
              onPressed: _completeVacate,
              child: const Text('Complete vacate & settlement'),
            ),
        ],
      ),
    );
  }
}
