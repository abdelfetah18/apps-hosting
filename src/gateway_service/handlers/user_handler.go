package handlers

import (
	"bytes"
	"encoding/json"
	"errors"
	"gateway/proto/user_service_pb"
	"io"
	"mime/multipart"
	"net/http"
	"os"
	"strings"

	"apps-hosting.com/messaging"
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/trace"

	"apps-hosting.com/logging"

	"google.golang.org/grpc/status"
)

type UserHandler struct {
	UserServiceClient user_service_pb.UserServiceClient
	Logger            logging.ServiceLogger
}

func NewUserHandler(userServiceClient user_service_pb.UserServiceClient, logger logging.ServiceLogger) UserHandler {
	return UserHandler{
		UserServiceClient: userServiceClient,
		Logger:            logger,
	}
}

func (handler *UserHandler) AuthHandler(w http.ResponseWriter, r *http.Request) {
	accessToken := r.Header.Get("Authorization")

	span := trace.SpanFromContext(r.Context())

	authResponse, err := handler.UserServiceClient.Auth(r.Context(), &user_service_pb.AuthRequest{AccessToken: accessToken})
	if err != nil {
		status, _ := status.FromError(err)
		messaging.WriteError(w, http.StatusInternalServerError, status.Message())
		span.SetAttributes(attribute.String("error", err.Error()))
		return
	}

	span.SetAttributes(attribute.String("user.id", authResponse.User.Id))
	messaging.WriteSuccess(w, "Authentication passed", authResponse.User)
}

func (handler *UserHandler) SignUpHandler(w http.ResponseWriter, r *http.Request) {
	signUpRequest := user_service_pb.SignUpRequest{}
	span := trace.SpanFromContext(r.Context())
	err := json.NewDecoder(r.Body).Decode(&signUpRequest)
	if err != nil {
		messaging.WriteError(w, http.StatusBadRequest, err.Error())
		span.SetAttributes(attribute.String("error", err.Error()))
		return
	}

	signUpResponse, err := handler.UserServiceClient.SignUp(r.Context(), &signUpRequest)
	if err != nil {
		status, _ := status.FromError(err)
		messaging.WriteError(w, http.StatusInternalServerError, status.Message())
		span.SetAttributes(attribute.String("error", err.Error()))
		return
	}

	span.SetAttributes(attribute.String("user.id", signUpResponse.User.Id))
	messaging.WriteSuccess(w, "SignUp Successfully", signUpResponse.User)
}

func (handler *UserHandler) SignInHandler(w http.ResponseWriter, r *http.Request) {
	span := trace.SpanFromContext(r.Context())
	signInRequest := user_service_pb.SignInRequest{}

	err := json.NewDecoder(r.Body).Decode(&signInRequest)
	if err != nil {
		messaging.WriteError(w, http.StatusBadRequest, err.Error())
		span.SetAttributes(attribute.String("error", err.Error()))
		return
	}

	signInResponse, err := handler.UserServiceClient.SignIn(r.Context(), &signInRequest)
	if err != nil {
		status, _ := status.FromError(err)
		messaging.WriteError(w, http.StatusInternalServerError, status.Message())
		span.SetAttributes(attribute.String("error", err.Error()))
		return
	}

	span.SetAttributes(attribute.String("user.id", signInResponse.UserSession.User.Id))
	messaging.WriteSuccess(w, "SignIn Successfully", signInResponse.UserSession)
}

func (handler *UserHandler) SignOutHandler(w http.ResponseWriter, r *http.Request) {
	accessToken := r.Header.Get("Authorization")

	span := trace.SpanFromContext(r.Context())

	_, err := handler.UserServiceClient.SignOut(r.Context(), &user_service_pb.SignOutRequest{AccessToken: accessToken})
	if err != nil {
		status, _ := status.FromError(err)
		messaging.WriteError(w, http.StatusInternalServerError, status.Message())
		span.SetAttributes(attribute.String("error", err.Error()))
		return
	}

	messaging.WriteSuccess(w, "Sign Out Successfully", nil)
}

func (handler *UserHandler) AuthMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		accessToken := r.Header.Get("Authorization")

		span := trace.SpanFromContext(r.Context())
		authResponse, err := handler.UserServiceClient.Auth(r.Context(), &user_service_pb.AuthRequest{
			AccessToken: accessToken,
		})

		if err != nil {
			handler.Logger.LogError(err.Error())
			status, _ := status.FromError(err)
			messaging.WriteError(w, http.StatusInternalServerError, status.Message())
			span.SetAttributes(attribute.String("error", err.Error()))
			return
		}

		span.SetAttributes(attribute.String("user.id", authResponse.User.Id))

		q := r.URL.Query()
		q.Set("user_id", authResponse.User.Id)
		r.URL.RawQuery = q.Encode()

		next.ServeHTTP(w, r)
	})
}

func (handler *UserHandler) GithubCallbackHandler(w http.ResponseWriter, r *http.Request) {
	code := r.URL.Query().Get("code")
	userId := r.URL.Query().Get("user_id")

	exchangeGitHubCodeForTokenResponse, err := handler.UserServiceClient.ExchangeGitHubCodeForToken(r.Context(), &user_service_pb.ExchangeGitHubCodeForTokenRequest{
		Code:   code,
		UserId: userId,
	})

	if err != nil {
		status, _ := status.FromError(err)
		messaging.WriteError(w, http.StatusInternalServerError, status.Message())
		return
	}

	messaging.WriteSuccess(w, "Github Callback Successfully", exchangeGitHubCodeForTokenResponse)
}

func (handler *UserHandler) GetGithubRepositoriesHandler(w http.ResponseWriter, r *http.Request) {
	userId := r.URL.Query().Get("user_id")

	getGithubRepositoriesResponse, err := handler.UserServiceClient.GetGithubRepositories(r.Context(), &user_service_pb.GetGithubRepositoriesRequest{
		UserId: userId,
	})

	if err != nil {
		status, _ := status.FromError(err)
		messaging.WriteError(w, http.StatusInternalServerError, status.Message())
		return
	}

	messaging.WriteSuccess(w, "Github Repositories Fetched Successfully", getGithubRepositoriesResponse.GithubRepositories)
}

func (handler *UserHandler) UpdateUserHandler(w http.ResponseWriter, r *http.Request) {
	span := trace.SpanFromContext(r.Context())

	userId := r.URL.Query().Get("user_id")

	err := r.ParseMultipartForm(10 << 20)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	username := r.FormValue("username")
	email := r.FormValue("email")

	if len(username) == 0 {
		http.Error(w, "username field must not be empty", http.StatusBadRequest)
		return
	}

	if len(email) == 0 {
		http.Error(w, "email field must not be empty", http.StatusBadRequest)
		return
	}

	var objectName string

	file, header, err := r.FormFile("profile_image")
	if err == nil {
		defer file.Close()

		var body bytes.Buffer
		writer := multipart.NewWriter(&body)

		part, err := writer.CreateFormFile("file", header.Filename)
		if err != nil {
			messaging.WriteError(w, http.StatusInternalServerError, "Failed to prepare profile image")
			return
		}

		if _, err := io.Copy(part, file); err != nil {
			messaging.WriteError(w, http.StatusInternalServerError, "Failed to read profile image")
			return
		}

		if err := writer.Close(); err != nil {
			messaging.WriteError(w, http.StatusInternalServerError, "Failed to prepare upload request")
			return
		}

		mediaServiceURL := strings.TrimRight(
			os.Getenv("MEDIA_SERVICE_BASE_URL"),
			"/",
		)

		req, err := http.NewRequestWithContext(
			r.Context(),
			http.MethodPost,
			mediaServiceURL+"/upload",
			&body,
		)
		if err != nil {
			messaging.WriteError(w, http.StatusInternalServerError, "Failed to create media request")
			return
		}

		req.Header.Set("Content-Type", writer.FormDataContentType())

		resp, err := http.DefaultClient.Do(req)
		if err != nil {
			handler.Logger.LogError("Failed to upload profile image to media service")
			handler.Logger.LogError(err.Error())

			span.SetAttributes(attribute.String("error", err.Error()))

			messaging.WriteError(w, http.StatusInternalServerError, "Failed to upload profile image")
			return
		}
		defer resp.Body.Close()

		if resp.StatusCode < 200 || resp.StatusCode >= 300 {
			messaging.WriteError(w, http.StatusInternalServerError, "Media service upload failed")
			return
		}

		var uploadResponse messaging.HttpResponse[struct {
			Key string `json:"key"`
		}]

		if err := json.NewDecoder(resp.Body).Decode(&uploadResponse); err != nil {
			messaging.WriteError(w, http.StatusInternalServerError, "Invalid media service response")
			return
		}

		objectName = uploadResponse.Data.Key

	} else if !errors.Is(err, http.ErrMissingFile) {
		messaging.WriteError(w, http.StatusBadRequest, "Invalid profile image")
		return
	}

	updateProfileImageKeyResponse, err := handler.UserServiceClient.UpdateProfile(
		r.Context(),
		&user_service_pb.UpdateProfileRequest{
			UserId:          userId,
			Username:        username,
			Email:           email,
			ProfileImageKey: objectName,
		},
	)

	if err != nil {
		messaging.WriteError(w, http.StatusBadRequest, err.Error())
		span.SetAttributes(attribute.String("error", err.Error()))
		return
	}

	messaging.WriteSuccess(
		w,
		"User Profile Updated Successfully",
		updateProfileImageKeyResponse.User,
	)
}
