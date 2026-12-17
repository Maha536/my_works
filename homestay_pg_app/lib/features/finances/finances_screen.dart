import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';

import '../../state/session_state.dart';
import 'expense_dialog.dart';

enum _RentFilter { unpaidOnly, all, paid, partial, unpaid }

class FinancesScreen extends StatefulWidget {
  const FinancesScreen({super.key});

  @override
  State<FinancesScreen> createState() => _FinancesScreenState();
}

class _FinancesScreenState extends State<FinancesScreen>
    with SingleTickerProviderStateMixin {
  late final TabController _tabs;
  List<Map<String, Object?>> _rentRows = [];
  List<Map<String, Object?>> _depositRows = [];
  List<Map<String, Object?>> _recentExpenses = [];
  double _depositTotal = 0;
  var _loading = true;
  _RentFilter _rentFilter = _RentFilter.unpaidOnly;

  @override
  void initState() {
    super.initState();
    _tabs = TabController(length: 3, vsync: this);
  }

  @override
  void dispose() {
    _tabs.dispose();
    super.dispose();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _load();
  }

  String? _statusParam(_RentFilter f) => switch (f) {
        _RentFilter.unpaidOnly => 'unpaid',
        _RentFilter.unpaid => 'unpaid',
        _RentFilter.partial => 'partial',
        _RentFilter.paid => 'paid',
        _RentFilter.all => 'all',
      };

  Future<void> _load() async {
    final session = context.read<SessionState>();
    final branchId = session.currentBranchId;
    if (branchId == null) {
      setState(() {
        _rentRows = [];
        _depositRows = [];
        _loading = false;
      });
      return;
    }
    await session.repository.syncMonthlyLedgersForBranch(branchId);
    final rent = await session.repository.currentMonthLedgerForBranch(
      branchId,
      statusFilter: _statusParam(_rentFilter),
    );
    final deposits = await session.repository.activeAssignmentsInBranch(branchId);
    final depositTotal = await session.repository.totalActiveDepositsForBranch(branchId);
    final now = DateTime.now();
    final start = DateTime(now.year, now.month, 1);
    final end = DateTime(now.year, now.month + 1, 0);
    final expenses = await session.repository.expensesDetailInRange(
      branchId: branchId,
      start: start,
      end: end,
    );
    if (!mounted) return;
    setState(() {
      _rentRows = rent;
      _depositRows = deposits;
      _depositTotal = depositTotal;
      _recentExpenses = expenses;
      _loading = false;
    });
  }

  Future<void> _recordPayment(Map<String, Object?> row) async {
    final due = (row['due_amount'] as num).toDouble();
    final received = (row['received_amount'] as num).toDouble();
    final balance = due - received;
    final amountCtrl = TextEditingController(text: balance.toStringAsFixed(0));
    final justificationCtrl = TextEditingController();
    var markFullyPaid = false;

    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => StatefulBuilder(
        builder: (context, setLocal) => AlertDialog(
          title: Text(row['full_name'] as String),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                '${row['period_yyyy_mm']} · Due ₹${due.toStringAsFixed(0)} · '
                'Deposit on file ₹${(row['deposit_paid'] as num).toStringAsFixed(0)}',
              ),
              Text('Received so far ₹${received.toStringAsFixed(0)}'),
              const SizedBox(height: 12),
              TextField(
                controller: amountCtrl,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(
                  labelText: 'Amount received now',
                  border: OutlineInputBorder(),
                ),
              ),
              CheckboxListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('Mark month as PAID'),
                value: markFullyPaid,
                onChanged: (v) => setLocal(() => markFullyPaid = v ?? false),
              ),
              if (markFullyPaid)
                TextField(
                  controller: justificationCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Justification if still short',
                    border: OutlineInputBorder(),
                  ),
                  maxLines: 2,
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

    final session = context.read<SessionState>();
    final amount = double.tryParse(amountCtrl.text) ?? 0;
    try {
      await session.repository.recordRentPayment(
        ledgerId: row['id'] as int,
        amountReceived: amount,
        paymentDate: DateTime.now(),
        forcePaid: markFullyPaid,
        justification:
            justificationCtrl.text.trim().isEmpty ? null : justificationCtrl.text.trim(),
      );
    } on ArgumentError catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message.toString())));
      return;
    }

    await _load();
  }

  Future<void> _addDepositTopUp(Map<String, Object?> row) async {
    final amountCtrl = TextEditingController();
    final noteCtrl = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text('Deposit · ${row['full_name']}'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text('Current deposit ₹${(row['deposit_paid'] as num).toStringAsFixed(0)}'),
            TextField(
              controller: amountCtrl,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(labelText: 'Add amount'),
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
    );
    if (ok != true || !mounted) return;
    final session = context.read<SessionState>();
    await session.repository.addDepositTopUp(
      assignmentId: row['id'] as int,
      amount: double.tryParse(amountCtrl.text) ?? 0,
      note: noteCtrl.text.trim().isEmpty ? null : noteCtrl.text.trim(),
    );
    await _load();
  }

  @override
  Widget build(BuildContext context) {
    final period = DateFormat('MMMM yyyy').format(DateTime.now());
    final currency = NumberFormat.currency(locale: 'en_IN', symbol: '₹');

    return Scaffold(
      backgroundColor: Colors.transparent,
      body: Column(
        children: [
          TabBar(
            controller: _tabs,
            tabs: const [
              Tab(text: 'This month rent'),
              Tab(text: 'Deposits'),
              Tab(text: 'Expenses'),
            ],
          ),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : TabBarView(
                    controller: _tabs,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Padding(
                            padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
                            child: Text(period, style: Theme.of(context).textTheme.titleSmall),
                          ),
                          SingleChildScrollView(
                            scrollDirection: Axis.horizontal,
                            padding: const EdgeInsets.symmetric(horizontal: 12),
                            child: Row(
                              children: [
                                FilterChip(
                                  label: const Text('Unpaid only'),
                                  selected: _rentFilter == _RentFilter.unpaidOnly,
                                  onSelected: (_) {
                                    setState(() => _rentFilter = _RentFilter.unpaidOnly);
                                    _load();
                                  },
                                ),
                                const SizedBox(width: 8),
                                FilterChip(
                                  label: const Text('All'),
                                  selected: _rentFilter == _RentFilter.all,
                                  onSelected: (_) {
                                    setState(() => _rentFilter = _RentFilter.all);
                                    _load();
                                  },
                                ),
                                const SizedBox(width: 8),
                                FilterChip(
                                  label: const Text('Paid'),
                                  selected: _rentFilter == _RentFilter.paid,
                                  onSelected: (_) {
                                    setState(() => _rentFilter = _RentFilter.paid);
                                    _load();
                                  },
                                ),
                              ],
                            ),
                          ),
                          Expanded(
                            child: RefreshIndicator(
                              onRefresh: _load,
                              child: _rentRows.isEmpty
                                  ? ListView(
                                      children: const [
                                        SizedBox(height: 80),
                                        Center(child: Text('No rows for this filter.')),
                                      ],
                                    )
                                  : ListView.builder(
                                      itemCount: _rentRows.length,
                                      itemBuilder: (context, i) {
                                        final row = _rentRows[i];
                                        final due = (row['due_amount'] as num).toDouble();
                                        final received = (row['received_amount'] as num).toDouble();
                                        final status = row['status'] as String;
                                        return ListTile(
                                          title: Text(row['full_name'] as String),
                                          subtitle: Text(
                                            'Due ₹${due.toStringAsFixed(0)} · '
                                            'Got ₹${received.toStringAsFixed(0)} · $status',
                                          ),
                                          onTap: () => _recordPayment(row),
                                        );
                                      },
                                    ),
                            ),
                          ),
                        ],
                      ),
                      Column(
                        children: [
                          ListTile(
                            title: const Text('Total deposits on hand'),
                            trailing: Text(
                              currency.format(_depositTotal),
                              style: Theme.of(context).textTheme.titleMedium,
                            ),
                          ),
                          Expanded(
                            child: RefreshIndicator(
                              onRefresh: _load,
                              child: ListView.builder(
                                itemCount: _depositRows.length,
                                itemBuilder: (context, i) {
                                  final row = _depositRows[i];
                                  return ListTile(
                                    title: Text(row['full_name'] as String),
                                    subtitle: Text(
                                      'Room ${row['room_number']} · Bed ${row['bed_code']}',
                                    ),
                                    trailing: Text(
                                      '₹${(row['deposit_paid'] as num).toStringAsFixed(0)}',
                                    ),
                                    onTap: () => _addDepositTopUp(row),
                                  );
                                },
                              ),
                            ),
                          ),
                        ],
                      ),
                      Column(
                        children: [
                          Padding(
                            padding: const EdgeInsets.all(12),
                            child: Align(
                              alignment: Alignment.centerLeft,
                              child: FilledButton.icon(
                                onPressed: () async {
                                  final branchId =
                                      context.read<SessionState>().currentBranchId;
                                  if (branchId == null) return;
                                  final added =
                                      await showAddExpenseDialog(context, branchId: branchId);
                                  if (added) await _load();
                                },
                                icon: const Icon(Icons.add),
                                label: const Text('Add expense'),
                              ),
                            ),
                          ),
                          Expanded(
                            child: RefreshIndicator(
                              onRefresh: _load,
                              child: _recentExpenses.isEmpty
                                  ? ListView(
                                      children: const [
                                        SizedBox(height: 80),
                                        Center(child: Text('No expenses this month.')),
                                      ],
                                    )
                                  : ListView.builder(
                                      itemCount: _recentExpenses.length,
                                      itemBuilder: (context, i) {
                                        final e = _recentExpenses[i];
                                        return ListTile(
                                          title: Text(e['category_name'] as String),
                                          subtitle: Text(e['expense_date'] as String),
                                          trailing: Text(
                                            currency.format((e['amount'] as num).toDouble()),
                                          ),
                                        );
                                      },
                                    ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
          ),
        ],
      ),
    );
  }
}
