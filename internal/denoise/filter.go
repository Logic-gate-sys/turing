package denoise

import "fmt"

type Config struct {
	VideoLevel string `json:"videoLevel"` // "none", "light", "medium", "strong"
	AudioClean bool   `json:"audioClean"`
}

func (c Config) VideoFilter() (string, error) {
	switch c.VideoLevel {
	case "", "none":
		return "", nil
	case "light":
		return "hqdn3d=luma_spatial=2.0:chroma_spatial=1.5:luma_tmp=3.0:chroma_tmp=2.5", nil
	case "medium":
		return "hqdn3d=luma_spatial=4.0:chroma_spatial=3.0:luma_tmp=6.0:chroma_tmp=4.5", nil
	case "strong":
		return "hqdn3d=luma_spatial=7.0:chroma_spatial=5.0:luma_tmp=10.0:chroma_tmp=7.5", nil
	default:
		return "", fmt.Errorf("unsupported video denoise level: %s", c.VideoLevel)
	}
}

func (c Config) AudioFilter() string {
	if !c.AudioClean {
		return ""
	}
	return "afftdn=nf=-25"
}