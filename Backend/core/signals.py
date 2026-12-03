"""Cache invalidation signals for Naija-Bay core models."""

from django.db.models.signals import post_delete, post_save

from NaijaBay.cache import (
    ATTRIBUTE_DEFINITIONS_CACHE,
    CATEGORY_LIST_CACHE,
    schedule_read_cache_invalidation,
)
from .models import AttributeDefinition, Category, SubCategory


def _invalidate_categories(**kwargs):
    schedule_read_cache_invalidation(CATEGORY_LIST_CACHE)


def _invalidate_attributes(**kwargs):
    schedule_read_cache_invalidation(ATTRIBUTE_DEFINITIONS_CACHE)


for model in (Category, SubCategory):
    post_save.connect(_invalidate_categories, sender=model, dispatch_uid=f"core.cache.categories.save.{model.__name__}")
    post_delete.connect(_invalidate_categories, sender=model, dispatch_uid=f"core.cache.categories.delete.{model.__name__}")

for model in (AttributeDefinition,):
    post_save.connect(_invalidate_attributes, sender=model, dispatch_uid=f"core.cache.attrs.save.{model.__name__}")
    post_delete.connect(_invalidate_attributes, sender=model, dispatch_uid=f"core.cache.attrs.delete.{model.__name__}")
