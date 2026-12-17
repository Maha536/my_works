import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';

import '../../data/repositories/homestay_repository.dart';
import '../../theme/glass_theme.dart';

class DashboardScreen extends StatelessWidget {
  const DashboardScreen({
    super.key,
    required this.companyName,
    required this.branchName,
    required this.stats,
    required this.onRefresh,
    this.pipeline = const [],
  });

  final String companyName;
  final String branchName;
  final DashboardStats? stats;
  final Future<void> Function() onRefresh;
  final List<Map<String, Object?>> pipeline;

  @override
  Widget build(BuildContext context) {
    final currency = NumberFormat.currency(locale: 'en_IN', symbol: '₹');
    return RefreshIndicator(
      onRefresh: onRefresh,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(
            companyName,
            style: Theme.of(context).textTheme.titleLarge,
          ),
          Text('Branch: $branchName', style: Theme.of(context).textTheme.bodyMedium),
          const SizedBox(height: 16),
          if (stats == null)
            const GlassPanel(
              child: Text('Add a branch and rooms to see occupancy.'),
            )
          else ...[
            Wrap(
              spacing: 12,
              runSpacing: 12,
              children: [
                _StatChip(
                  label: 'Occupied',
                  value: '${stats!.occupied}/${stats!.totalBeds}',
                ),
                _StatChip(label: 'Vacant', value: '${stats!.vacant}'),
                _StatChip(label: 'Notice', value: '${stats!.noticePeriod}'),
                _StatChip(
                  label: 'Outstanding',
                  value: currency.format(stats!.outstandingRent),
                ),
              ],
            ),
          ],
          if (pipeline.isNotEmpty) ...[
            const SizedBox(height: 16),
            Text('30-day vacancy pipeline', style: Theme.of(context).textTheme.titleMedium),
            GlassPanel(
              padding: EdgeInsets.zero,
              child: Column(
                children: [
                  for (final p in pipeline)
                    ListTile(
                      dense: true,
                      leading: const Icon(Icons.event_outlined),
                      title: Text('Room ${p['room_number']} · Bed ${p['bed_code']}'),
                      subtitle: Text(
                        '${p['full_name']} → vacating ${p['planned_vacate_date']}',
                      ),
                    ),
                ],
              ),
            ),
          ],
          const SizedBox(height: 24),
          Text('Quick actions', style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            children: [
              FilledButton.tonal(
                onPressed: () => context.push('/tenants/add'),
                child: const Text('Add tenant'),
              ),
              FilledButton.tonal(
                onPressed: () => context.push('/rooms/add'),
                child: const Text('Add room'),
              ),
              FilledButton.tonal(
                onPressed: () => context.go('/finances'),
                child: const Text('Record rent'),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _StatChip extends StatelessWidget {
  const _StatChip({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 156,
      child: GlassPanel(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        borderRadius: 18,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              label,
              style: Theme.of(context).textTheme.labelMedium?.copyWith(
                    color: Colors.white70,
                  ),
            ),
            const SizedBox(height: 4),
            Text(
              value,
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
            ),
          ],
        ),
      ),
    );
  }
}
