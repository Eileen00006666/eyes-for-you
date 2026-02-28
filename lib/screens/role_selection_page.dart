import 'package:flutter/material.dart';
import '../ui/app_theme.dart';
import '../ui/widgets.dart';
import 'user_login_page.dart';
import 'volunteer_login_page.dart';

class RoleSelectionPage extends StatelessWidget {
  static const String route = '/role';
  const RoleSelectionPage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.bg,
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 26),
          child: Column(
            children: [
              const SizedBox(height: 40),

              Text('FindWithMe', style: AppTheme.brandTitle(40)),
              const SizedBox(height: 6),
              const Text('Access Navigation for All', style: AppTheme.subtitle),

              const SizedBox(height: 70),
              Text(
                'Choose\nYour Role',
                style: AppTheme.bigHeading(44),
                textAlign: TextAlign.center,
              ),

              const Spacer(),

              BigRoleButton(
                text: 'USER',
                onPressed: () => Navigator.pushNamed(context, UserLoginPage.route),
              ),
              const SizedBox(height: 26),
              BigRoleButton(
                text: 'VOLUNTEER',
                onPressed: () => Navigator.pushNamed(context, VolunteerLoginPage.route),
              ),

              const Spacer(),
              const SizedBox(height: 20),
              const BottomHomeIndicator(),
              const SizedBox(height: 10),
            ],
          ),
        ),
      ),
    );
  }
}


