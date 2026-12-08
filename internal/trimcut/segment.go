package trimcut

import "errors"

type Config struct {
	StartSec    float64 `json:"startSec"`
	EndSec      float64 `json:"endSec"`
	CutStartSec float64 `json:"cutStartSec"`
	CutEndSec   float64 `json:"cutEndSec"`
}

type Range struct {
	StartSec float64
	EndSec   float64
}

func (c Config) HasMiddleCut() bool {
	return c.CutEndSec > c.CutStartSec && c.CutStartSec >= 0
}

func (c Config) ResolveRanges() ([]Range, error) {
	if c.StartSec < 0 || c.EndSec < 0 || c.CutStartSec < 0 || c.CutEndSec < 0 {
		return nil, errors.New("timestamps cannot be negative")
	}
	if c.EndSec > 0 && c.EndSec <= c.StartSec {
		return nil, errors.New("trim end must be greater than trim start")
	}
	if !c.HasMiddleCut() {
		return []Range{{StartSec: c.StartSec, EndSec: c.EndSec}}, nil
	}
	if c.CutStartSec <= c.StartSec {
		return nil, errors.New("cut start must be greater than trim start")
	}
	if c.EndSec > 0 && c.CutEndSec >= c.EndSec {
		return nil, errors.New("cut end must be less than trim end")
	}
	return []Range{
		{StartSec: c.StartSec, EndSec: c.CutStartSec},
		{StartSec: c.CutEndSec, EndSec: c.EndSec},
	}, nil
}