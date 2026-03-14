package main

import (
	"context"
	"errors"
	"time"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

type MongoStore struct {
	db *mongo.Database
}

func NewMongoStore(client *mongo.Client, dbName string) *MongoStore {
	return &MongoStore{db: client.Database(dbName)}
}

type TemplateMeta struct {
	ID         primitive.ObjectID `bson:"_id,omitempty" json:"id,omitempty"`
	TemplateID string             `bson:"template_id" json:"templateId"`
	Category   string             `bson:"category" json:"category"`
	Title      string             `bson:"title" json:"title"`
	Draft      string             `bson:"draft" json:"draft"`
	Vars       []string           `bson:"vars" json:"vars"`
	CreatedAt  time.Time          `bson:"created_at" json:"createdAt"`
	UpdatedAt  time.Time          `bson:"updated_at" json:"updatedAt"`
}

func (s *MongoStore) Templates(ctx context.Context, category string) ([]TemplateMeta, error) {
	col := s.db.Collection("templates")
	filter := bson.M{}
	if category != "" {
		filter["category"] = category
	}

	cur, err := col.Find(ctx, filter)
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)

	var out []TemplateMeta
	if err := cur.All(ctx, &out); err != nil {
		return nil, err
	}

	return out, nil
}

func (s *MongoStore) GetTemplateByID(ctx context.Context, templateID string) (*TemplateMeta, error) {
	col := s.db.Collection("templates")

	var t TemplateMeta
	if err := col.FindOne(ctx, bson.M{"template_id": templateID}).Decode(&t); err != nil {
		if err == mongo.ErrNoDocuments {
			return nil, nil
		}
		return nil, err
	}

	return &t, nil
}

func (s *MongoStore) SaveTemplate(ctx context.Context, t *TemplateMeta) error {
	col := s.db.Collection("templates")
	now := time.Now().UTC()

	t.UpdatedAt = now
	if t.CreatedAt.IsZero() {
		t.CreatedAt = now
	}
	if t.TemplateID == "" {
		t.TemplateID = primitive.NewObjectID().Hex()
	}

	_, err := col.UpdateOne(
		ctx,
		bson.M{"template_id": t.TemplateID},
		bson.M{"$set": t},
		options.Update().SetUpsert(true),
	)
	return err
}

func (s *MongoStore) DeleteTemplate(ctx context.Context, templateID string) error {
	col := s.db.Collection("templates")

	res, err := col.DeleteOne(ctx, bson.M{"template_id": templateID})
	if err != nil {
		return err
	}
	if res.DeletedCount == 0 {
		return errors.New("not found")
	}

	return nil
}
