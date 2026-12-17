import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../../config/brand_config.dart';
import '../../state/session_state.dart';
import '../../theme/glass_theme.dart';

class SetupWizardScreen extends StatefulWidget {
  const SetupWizardScreen({super.key});

  @override
  State<SetupWizardScreen> createState() => _SetupWizardScreenState();
}

class _SetupWizardScreenState extends State<SetupWizardScreen> {
  final _page = PageController();
  var _step = 0;

  final _companyName = TextEditingController(text: BrandConfig.current.companyDisplayName);
  final _branchName = TextEditingController();
  final _branchAddress = TextEditingController();
  final _managerPhone = TextEditingController();

  var _saving = false;

  @override
  void dispose() {
    _page.dispose();
    _companyName.dispose();
    _branchName.dispose();
    _branchAddress.dispose();
    _managerPhone.dispose();
    super.dispose();
  }

  Future<void> _finish() async {
    if (_branchName.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Branch name is required.')),
      );
      return;
    }
    setState(() => _saving = true);
    final session = context.read<SessionState>();
    await session.repository.completeOnboarding(
      companyName: _companyName.text.trim(),
      branchName: _branchName.text.trim(),
      branchAddress: _branchAddress.text.trim().isEmpty ? null : _branchAddress.text.trim(),
      managerPhone: _managerPhone.text.trim().isEmpty ? null : _managerPhone.text.trim(),
    );
    await session.markOnboardingDone();
    if (!mounted) return;
    setState(() => _saving = false);
    context.go('/');
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.transparent,
      appBar: AppBar(title: const Text('Setup'), backgroundColor: Colors.transparent),
      body: Column(
        children: [
          LinearProgressIndicator(value: (_step + 1) / 3),
          Expanded(
            child: PageView(
              controller: _page,
              physics: const NeverScrollableScrollPhysics(),
              onPageChanged: (i) => setState(() => _step = i),
              children: [
                _StepPage(
                  title: 'Welcome',
                  child: GlassPanel(
                    child: Text(
                      'Set up ${BrandConfig.current.appName}. All data stays on this device.',
                      style: Theme.of(context).textTheme.bodyLarge,
                    ),
                  ),
                ),
                _StepPage(
                  title: 'Company',
                  child: TextField(
                    controller: _companyName,
                    decoration: const InputDecoration(
                      labelText: 'Company / property name',
                      border: OutlineInputBorder(),
                    ),
                  ),
                ),
                _StepPage(
                  title: 'First branch',
                  child: Column(
                    children: [
                      TextField(
                        controller: _branchName,
                        decoration: const InputDecoration(
                          labelText: 'Branch name *',
                          border: OutlineInputBorder(),
                        ),
                      ),
                      const SizedBox(height: 12),
                      TextField(
                        controller: _branchAddress,
                        decoration: const InputDecoration(
                          labelText: 'Address',
                          border: OutlineInputBorder(),
                        ),
                      ),
                      const SizedBox(height: 12),
                      TextField(
                        controller: _managerPhone,
                        keyboardType: TextInputType.phone,
                        decoration: const InputDecoration(
                          labelText: 'Contact phone',
                          border: OutlineInputBorder(),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              children: [
                if (_step > 0)
                  TextButton(
                    onPressed: _saving
                        ? null
                        : () {
                            _page.previousPage(
                              duration: const Duration(milliseconds: 250),
                              curve: Curves.easeOut,
                            );
                            setState(() => _step -= 1);
                          },
                    child: const Text('Back'),
                  ),
                const Spacer(),
                FilledButton(
                  onPressed: _saving
                      ? null
                      : () async {
                          if (_step < 2) {
                            _page.nextPage(
                              duration: const Duration(milliseconds: 250),
                              curve: Curves.easeOut,
                            );
                            setState(() => _step += 1);
                          } else {
                            await _finish();
                          }
                        },
                  child: _saving
                      ? const SizedBox(
                          width: 22,
                          height: 22,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : Text(_step < 2 ? 'Next' : 'Finish'),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _StepPage extends StatelessWidget {
  const _StepPage({required this.title, required this.child});

  final String title;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: Theme.of(context).textTheme.headlineSmall),
          const SizedBox(height: 24),
          child,
        ],
      ),
    );
  }
}
