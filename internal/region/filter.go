package region

import (
	"errors"
	"fmt"
)

type Config struct {
	WatermarkMode string `json:"watermarkMode"` // "none", "delogo", "blur"
	CropEnabled   bool   `json:"cropEnabled"`
	X             int    `json:"x"`
	Y             int    `json:"y"`
	W             int    `json:"w"`
	H             int    `json:"h"`
}

func (c Config) validateBox() error {
	if c.X < 0 || c.Y < 0 {
		return errors.New("region X and Y must be non-negative")
	}
	if c.W <= 0 || c.H <= 0 {
		return errors.New("region width and height must be greater than 0")
	}
	return nil
}

func (c Config) VideoFilter() (filter string, complex bool, err error) {
	if c.CropEnabled {
		if err := c.validateBox(); err != nil {
			return "", false, err
		}
		return fmt.Sprintf("crop=%d:%d:%d:%d", c.W, c.H, c.X, c.Y), false, nil
	}

	switch c.WatermarkMode {
	case "", "none":
		return "", false, nil
	case "delogo":
		if err := c.validateBox(); err != nil {
			return "", false, err
		}
		return fmt.Sprintf("delogo=x=%d:y=%d:w=%d:h=%d:show=0", c.X, c.Y, c.W, c.H), false, nil
	case "blur":
		if err := c.validateBox(); err != nil {
			return "", false, err
		}
		f := fmt.Sprintf(
			"split[base][toblur];[toblur]crop=%d:%d:%d:%d,gblur=sigma=12[blurred];[base][blurred]overlay=%d:%d",
			c.W, c.H, c.X, c.Y, c.X, c.Y,
		)
		return f, true, nil
	default:
		return "", false, fmt.Errorf("unsupported watermark mode: %s", c.WatermarkMode)
	}
}