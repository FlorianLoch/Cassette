package spotify

import (
	"context"
	"net/http"

	spotifyAPI "github.com/zmb3/spotify/v2"
	"golang.org/x/oauth2"
)

type SpotAuthenticator interface {
	AuthURL(state string, opts ...oauth2.AuthCodeOption) string
	Token(ctx context.Context, state string, r *http.Request, opts ...oauth2.AuthCodeOption) (*oauth2.Token, error)
}

type SpotClient interface {
	CurrentUser(ctx context.Context) (*spotifyAPI.PrivateUser, error)
	GetAlbumTracks(ctx context.Context, id spotifyAPI.ID, opts ...spotifyAPI.RequestOption) (*spotifyAPI.SimpleTrackPage, error)
	GetPlaylist(ctx context.Context, playlistID spotifyAPI.ID, opts ...spotifyAPI.RequestOption) (*spotifyAPI.FullPlaylist, error)
	GetPlaylistTracks(ctx context.Context, playlistID spotifyAPI.ID, opts ...spotifyAPI.RequestOption) (*spotifyAPI.PlaylistTrackPage, error)
	Pause(ctx context.Context) error
	PlayerState(ctx context.Context, opts ...spotifyAPI.RequestOption) (*spotifyAPI.PlayerState, error)
	PlayerDevices(ctx context.Context) ([]spotifyAPI.PlayerDevice, error)
	PlayOpt(ctx context.Context, opt *spotifyAPI.PlayOptions) error
	Shuffle(ctx context.Context, shuffle bool) error
}
