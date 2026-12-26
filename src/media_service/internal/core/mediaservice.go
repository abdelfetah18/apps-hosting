package core

import (
	"context"

	"apps-hosting.com/mediaservice/proto/media_service_pb"
)

type MediaServiceServer struct {
	media_service_pb.UnimplementedMediaServiceServer
}

func NewMediaServiceServer() *MediaServiceServer {
	return &MediaServiceServer{}
}

func (s *MediaServiceServer) Health(ctx context.Context, _ *media_service_pb.HealthRequest) (*media_service_pb.HealthResponse, error) {
	return &media_service_pb.HealthResponse{
		Status:  "success",
		Message: "OK",
	}, nil
}
