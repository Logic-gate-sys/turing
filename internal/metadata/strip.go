package metadata

type Config struct {
	StripAll bool `json:"stripAll"`
}

func (c Config) StreamAndMetaArgs() []string {
	args := []string{"-map", "0:v", "-map", "0:a?"}
	if c.StripAll {
		args = append(args, "-map_metadata", "-1")
	}
	return args
}