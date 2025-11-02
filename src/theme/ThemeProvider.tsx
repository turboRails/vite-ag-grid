import { FunctionComponent, useMemo, PropsWithChildren } from 'react';
import InitColorSchemeScript from '@mui/material/InitColorSchemeScript';
import { CssBaseline } from '@mui/material';
import { createTheme, responsiveFontSizes, ThemeProvider as MuiThemeProvider } from '@mui/material/styles';

const COLOR_SCHEME_SELECTOR = 'class'; // Must be same in cssVariables and in <InitColorSchemeScript attribute="xxx" />

function getThemeForLightAndDarkMode() {
  const themeForLightAndDarkWithCssVariables = createTheme({
    palette: {
      mode: 'dark',
    },
  });
  const responsiveTheme = responsiveFontSizes(themeForLightAndDarkWithCssVariables); // Make the Typography responsive
  return responsiveTheme;
}

/**
 * Renders everything needed to get MUI theme working
 * The Light or Dark themes applied depending on .muiMode state
 */
const ThemeProvider: FunctionComponent<PropsWithChildren> = ({ children }) => {
  const muiMode = 'dark'; // TODO: Replace with useDarkMode() hook

  const dualModeTheme = useMemo(() => getThemeForLightAndDarkMode(), []); // Create the theme only once

  return (
    <MuiThemeProvider theme={dualModeTheme}>
      <InitColorSchemeScript attribute={COLOR_SCHEME_SELECTOR} defaultMode={muiMode} />
      <CssBaseline
        // Note: Must be rendered inside the ThemeProvider, otherwise it won't work when the DarkMode changes
        enableColorScheme
      />
      {children}
    </MuiThemeProvider>
  );
};

export default ThemeProvider;
