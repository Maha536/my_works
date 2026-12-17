import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:printing/printing.dart';
import 'package:provider/provider.dart';

import '../../data/models/models.dart';
import '../../services/report_pdf_service.dart';
import '../../state/session_state.dart';
import '../../utils/report_periods.dart';

class ReportsScreen extends StatefulWidget {
  const ReportsScreen({super.key});

  @override
  State<ReportsScreen> createState() => _ReportsScreenState();
}

class _ReportsScreenState extends State<ReportsScreen> {
  ReportPeriodType _periodType = ReportPeriodType.monthly;
  DateTime _anchor = DateTime.now();
  var _allBranches = false;
  ProfitLossSummary? _summary;
  List<Map<String, Object?>> _expenses = [];
  List<Map<String, Object?>> _otherIncome = [];
  var _loading = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _refresh());
  }

  Future<void> _refresh() async {
    final session = context.read<SessionState>();
    if (!session.onboardingComplete) return;
    setState(() => _loading = true);
    final range = ReportPeriods.resolve(_periodType, _anchor);
    final branchId = _allBranches ? null : session.currentBranchId;
    final branchLabel = _allBranches
        ? 'All branches'
        : (session.currentBranch?.name ?? '—');
    final summary = await session.repository.buildPnl(
      branchId: branchId,
      start: range.start,
      end: range.end,
      branchLabel: branchLabel,
    );
    final expenses = await session.repository.expensesDetailInRange(
      branchId: branchId,
      start: range.start,
      end: range.end,
    );
    final other = await session.repository.otherIncomeDetailInRange(
      branchId: branchId,
      start: range.start,
      end: range.end,
    );
    if (!mounted) return;
    setState(() {
      _summary = summary;
      _expenses = expenses;
      _otherIncome = other;
      _loading = false;
    });
  }

  Future<void> _addExpense() async {
    final session = context.read<SessionState>();
    final branchId = session.currentBranchId;
    if (branchId == null) return;
    final categories = await session.repository.listExpenseCategories();
    var categoryId = categories.first.id;
    final amountCtrl = TextEditingController();
    final noteCtrl = TextEditingController();
    final dateCtrl = TextEditingController(
      text: DateFormat('yyyy-MM-dd').format(DateTime.now()),
    );
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => StatefulBuilder(
        builder: (context, setLocal) => AlertDialog(
          title: const Text('Add expense'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              DropdownButtonFormField<int>(
                value: categoryId,
                items: [
                  for (final c in categories)
                    DropdownMenuItem(value: c.id, child: Text(c.name)),
                ],
                onChanged: (v) => setLocal(() => categoryId = v ?? categoryId),
              ),
              TextField(
                controller: amountCtrl,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(labelText: 'Amount (INR)'),
              ),
              TextField(
                controller: dateCtrl,
                decoration: const InputDecoration(labelText: 'Date yyyy-MM-dd'),
              ),
              TextField(
                controller: noteCtrl,
                decoration: const InputDecoration(labelText: 'Note'),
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
    if (ok != true || !mounted) return;
    final date = DateTime.tryParse(dateCtrl.text) ?? DateTime.now();
    await session.repository.insertExpense(
      branchId: branchId,
      categoryId: categoryId,
      date: date,
      amount: double.tryParse(amountCtrl.text) ?? 0,
      note: noteCtrl.text.trim().isEmpty ? null : noteCtrl.text.trim(),
    );
    await _refresh();
  }

  Future<void> _addOtherIncome() async {
    final session = context.read<SessionState>();
    final branchId = session.currentBranchId;
    if (branchId == null) return;
    final typeCtrl = TextEditingController(text: 'Miscellaneous');
    final amountCtrl = TextEditingController();
    final dateCtrl = TextEditingController(
      text: DateFormat('yyyy-MM-dd').format(DateTime.now()),
    );
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Other income'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(controller: typeCtrl, decoration: const InputDecoration(labelText: 'Type')),
            TextField(
              controller: amountCtrl,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(labelText: 'Amount'),
            ),
            TextField(
              controller: dateCtrl,
              decoration: const InputDecoration(labelText: 'Date yyyy-MM-dd'),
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
    await session.repository.insertOtherIncome(
      branchId: branchId,
      incomeType: typeCtrl.text.trim(),
      date: DateTime.tryParse(dateCtrl.text) ?? DateTime.now(),
      amount: double.tryParse(amountCtrl.text) ?? 0,
    );
    await _refresh();
  }

  Future<void> _exportPdf() async {
    final session = context.read<SessionState>();
    final company = session.settings;
    final summary = _summary;
    if (company == null || summary == null) return;
    final doc = await ReportPdfService().buildPnlPdf(
      company: company,
      summary: summary,
      expenseLines: _expenses,
      otherIncomeLines: _otherIncome,
    );
    await Printing.layoutPdf(onLayout: (_) => doc.save());
  }

  @override
  Widget build(BuildContext context) {
    final currency = NumberFormat.currency(locale: 'en_IN', symbol: '₹');
    return Scaffold(
      backgroundColor: Colors.transparent,
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _refresh,
              child: ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  SegmentedButton<ReportPeriodType>(
                    segments: const [
                      ButtonSegment(value: ReportPeriodType.monthly, label: Text('Month')),
                      ButtonSegment(value: ReportPeriodType.quarterly, label: Text('Quarter')),
                      ButtonSegment(value: ReportPeriodType.halfYearly, label: Text('Half')),
                      ButtonSegment(value: ReportPeriodType.yearly, label: Text('Year')),
                    ],
                    selected: {_periodType},
                    onSelectionChanged: (s) {
                      setState(() => _periodType = s.first);
                      _refresh();
                    },
                  ),
                  ListTile(
                    title: const Text('Report anchor month'),
                    subtitle: Text(DateFormat('MMMM yyyy').format(_anchor)),
                    trailing: const Icon(Icons.calendar_month),
                    onTap: () async {
                      final picked = await showDatePicker(
                        context: context,
                        firstDate: DateTime(2020),
                        lastDate: DateTime(2100),
                        initialDate: _anchor,
                      );
                      if (picked != null) {
                        setState(() => _anchor = picked);
                        await _refresh();
                      }
                    },
                  ),
                  SwitchListTile(
                    title: const Text('All branches'),
                    value: _allBranches,
                    onChanged: (v) {
                      setState(() => _allBranches = v);
                      _refresh();
                    },
                  ),
                  if (_summary != null) ...[
                    const SizedBox(height: 8),
                    Text(
                      _summary!.isLoss ? 'Net loss' : 'Net profit',
                      style: Theme.of(context).textTheme.headlineSmall,
                    ),
                    Text(
                      currency.format(_summary!.netProfit),
                      style: TextStyle(
                        color: _summary!.isLoss ? Colors.red.shade700 : Colors.green.shade700,
                        fontSize: 28,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    Text('Rent collected: ${currency.format(_summary!.rentIncome)}'),
                    Text('Other income: ${currency.format(_summary!.otherIncome)}'),
                    Text('Expenses: ${currency.format(_summary!.totalExpenses)}'),
                  ],
                  const SizedBox(height: 16),
                  Wrap(
                    spacing: 8,
                    children: [
                      FilledButton.tonal(
                        onPressed: _addExpense,
                        child: const Text('Add expense'),
                      ),
                      FilledButton.tonal(
                        onPressed: _addOtherIncome,
                        child: const Text('Add income'),
                      ),
                      FilledButton(
                        onPressed: _summary == null ? null : _exportPdf,
                        child: const Text('Export PDF'),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  Text('Expenses', style: Theme.of(context).textTheme.titleMedium),
                  if (_expenses.isEmpty)
                    const Text('None in this period.')
                  else
                    ..._expenses.map(
                      (e) => ListTile(
                        dense: true,
                        title: Text(e['category_name'] as String),
                        subtitle: Text(e['expense_date'] as String),
                        trailing: Text(currency.format((e['amount'] as num).toDouble())),
                      ),
                    ),
                  const SizedBox(height: 8),
                  Text('Other income', style: Theme.of(context).textTheme.titleMedium),
                  if (_otherIncome.isEmpty)
                    const Text('None in this period.')
                  else
                    ..._otherIncome.map(
                      (e) => ListTile(
                        dense: true,
                        title: Text(e['income_type'] as String),
                        subtitle: Text(e['income_date'] as String),
                        trailing: Text(currency.format((e['amount'] as num).toDouble())),
                      ),
                    ),
                ],
              ),
            ),
    );
  }
}
