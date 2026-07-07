import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme';

type Props = {
  children: ReactNode;
};

type State = {
  error: Error | null;
};

/** Themed fallback shown when a descendant throws during render. */
function ErrorFallback({ error, onReset }: { error: Error; onReset: () => void }) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background, padding: theme.spacing.xl },
      ]}
    >
      <Text
        accessibilityRole="header"
        style={[styles.title, { color: theme.colors.text, marginBottom: theme.spacing.sm }]}
      >
        Something went wrong
      </Text>
      <Text
        style={[
          styles.message,
          { color: theme.colors.textSecondary, marginBottom: theme.spacing.xl },
        ]}
      >
        {error.message || 'An unexpected error occurred.'}
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={onReset}
        style={({ pressed }) => [
          styles.button,
          {
            backgroundColor: theme.colors.primary,
            borderRadius: theme.radii.md,
            paddingVertical: theme.spacing.md,
            paddingHorizontal: theme.spacing.xl,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <Text style={[styles.buttonLabel, { color: theme.colors.onPrimary }]}>Try again</Text>
      </Pressable>
    </View>
  );
}

/**
 * Top-level error boundary. Catches render-time errors in the tree, logs them
 * (wire to a crash reporter such as Sentry later), and offers a recovery action.
 * Must be rendered inside {@link ThemeProvider} so the fallback is themed.
 */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, info.componentStack);
  }

  reset = () => this.setState({ error: null });

  override render() {
    if (this.state.error) {
      return <ErrorFallback error={this.state.error} onReset={this.reset} />;
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
    textAlign: 'center',
  },
  message: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
});
