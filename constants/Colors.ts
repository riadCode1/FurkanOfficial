/** Shared colors resolve from the palette selected in Settings. */
import { RFPercentage, RFValue } from "react-native-responsive-fontsize";

export const themePalettes = {
    forest: {
        name: "Forest & Gold",
        description: "The original Furqan colors",
        colors: {
            text: "#FFFFFF",
            textGray: "#B3B3B3",
            textTab: "#B3B3B3",
            border: "rgba(255,255,255,0.12)",
            blue: "#D6B36A",
            green: "#1ED760",
            gold: "#D6B36A",
            background: "#171612",
            backgroundRGB: "rgba(30,30,30,0.5)",
            backgroundTint: "#1D2C23",
            tint: "#B8944F",
            icon: "#9BA1A6",
            tintLight: "#D6B36A",
            tabIconDefault: "#9BA1A6",
            tabIconSelected: "#B8944F",
            rgb: "rgb(40,40,40)",
            barbottom: "#1D2C23",
        },
        audioColors: {
            background: "#171612",
            surface: "#132019",
            elevated: "#19271F",
            artworkPlaceholder: "#1D2C23",
            text: "#FFFFFF",
            secondaryText: "#B3B3B3",
            mutedText: "#7A7A7A",
            accent: "#D6B36A",
            accentPressed: "#B8944F",
            accentMuted: "rgba(30, 215, 96, 0.14)",
            separator: "rgba(255, 255, 255, 0.08)",
        },
    },
    ocean: {
        name: "Midnight Ocean",
        description: "Deep blue with a bright aqua accent",
        colors: {
            text: "#F4F8FF",
            textGray: "#A8B6CA",
            textTab: "#A8B6CA",
            border: "rgba(205,225,255,0.14)",
            blue: "#63C7E8",
            green: "#63D8B1",
            gold: "#63C7E8",
            background: "#0B1220",
            backgroundRGB: "rgba(13,25,43,0.78)",
            backgroundTint: "#142238",
            tint: "#38AFCF",
            icon: "#9BAEC7",
            tintLight: "#8CDEF3",
            tabIconDefault: "#9BAEC7",
            tabIconSelected: "#63C7E8",
            rgb: "rgb(23,39,62)",
            barbottom: "#142238",
        },
        audioColors: {
            background: "#0B1220",
            surface: "#111C2E",
            elevated: "#1A2940",
            artworkPlaceholder: "#142238",
            text: "#F4F8FF",
            secondaryText: "#A8B6CA",
            mutedText: "#7487A2",
            accent: "#63C7E8",
            accentPressed: "#38AFCF",
            accentMuted: "rgba(99, 199, 232, 0.16)",
            separator: "rgba(205, 225, 255, 0.1)",
        },
    },
    plum: {
        name: "Rose & Blush",
        description: "Light rose and blush tones",
        gradientColors: ["#D889A5", "#B83F68", "#8F3D5C"],
        colors: {
            text: "#402731",
            textGray: "#755B65",
            textTab: "#755B65",
            border: "rgba(126,72,91,0.24)",
            blue: "#B83F68",
            green: "#49876B",
            gold: "#B83F68",
            background: "#FFF7FA",
            backgroundRGB: "rgba(255,247,250,0.88)",
            backgroundTint: "#FBE8EF",
            tint: "#A83259",
            icon: "#94727E",
            tintLight: "#D46D91",
            tabIconDefault: "#94727E",
            tabIconSelected: "#B83F68",
            rgb: "rgb(251,232,239)",
            barbottom: "#FBE8EF",
        },
        audioColors: {
            background: "#FFF7FA",
            surface: "#FFFFFF",
            elevated: "#FBE8EF",
            artworkPlaceholder: "#F4D6E1",
            text: "#402731",
            secondaryText: "#755B65",
            mutedText: "#94727E",
            accent: "#B83F68",
            accentPressed: "#A83259",
            accentMuted: "rgba(184, 63, 104, 0.12)",
            separator: "rgba(126, 72, 91, 0.24)",
        },
    },
} as const;

export type ThemePaletteId = keyof typeof themePalettes;
let activePaletteId: ThemePaletteId = "forest";

export const isThemePaletteId = (value: string): value is ThemePaletteId =>
    Object.prototype.hasOwnProperty.call(themePalettes, value);

export const setActiveThemePalette = (paletteId: ThemePaletteId) => {
    activePaletteId = paletteId;
};

export const getActiveThemePalette = () => activePaletteId;
export const getThemePalette = (paletteId: ThemePaletteId) => themePalettes[paletteId];

const activeColors = () => themePalettes[activePaletteId].colors;
const activeAudioColors = () => themePalettes[activePaletteId].audioColors;

export const TextH ={

    h1:RFValue(18),
    h2:RFValue(14),
    h3:RFValue(12),
    h16:RFValue(16),
    h24:RFValue(24),
}
export const Colors = {
    get text() { return activeColors().text; },
    get textGray() { return activeColors().textGray; },
    get textTab() { return activeColors().textTab; },
    get border() { return activeColors().border; },
    get blue() { return activeColors().blue; },
    get green() { return activeColors().green; },
    get gold() { return activeColors().gold; },
    get background() { return activeColors().background; },
    get backgroundRGB() { return activeColors().backgroundRGB; },
    get backgroundTint() { return activeColors().backgroundTint; },
    get tint() { return activeColors().tint; },
    get icon() { return activeColors().icon; },
    get tintLight() { return activeColors().tintLight; },
    get tabIconDefault() { return activeColors().tabIconDefault; },
    get tabIconSelected() { return activeColors().tabIconSelected; },
    get rgb() { return activeColors().rgb; },
    get barbottom() { return activeColors().barbottom; },
};

export const AudioColors = {
    get background() { return activeAudioColors().background; },
    get surface() { return activeAudioColors().surface; },
    get elevated() { return activeAudioColors().elevated; },
    get artworkPlaceholder() { return activeAudioColors().artworkPlaceholder; },
    get text() { return activeAudioColors().text; },
    get secondaryText() { return activeAudioColors().secondaryText; },
    get mutedText() { return activeAudioColors().mutedText; },
    get accent() { return activeAudioColors().accent; },
    get accentPressed() { return activeAudioColors().accentPressed; },
    get accentMuted() { return activeAudioColors().accentMuted; },
    get separator() { return activeAudioColors().separator; },
};
